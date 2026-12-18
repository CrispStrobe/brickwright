// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stm32WiredReplayFactory} from './lib/crisplib-stm32-wired-replay.mjs';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';

const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const cards = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
const profiles = ['stm32f030', 'stm32g030'];
const languages = ['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal'];
for (const profile of profiles) {
    for (const language of languages) {
        const card = cards.find(entry => entry.authored === profile && entry.id.endsWith('-ds3231-calendar-' + language));
        assert.ok(card, profile + ' ' + language);
        const data = JSON.parse(readFileSync(new URL(card.files.circuit, root), 'utf8'));
        const firmware = readFileSync(new URL(card.files.rom, root));
        const trace = [];
        const {board, output} = stm32WiredReplayFactory(profile, firmware)(data, {
            complete: /(?:CALENDAR (?:OK|FAILED)|I2C[- ](?:OK|ERROR))\r?\n/,
            wiredPins: ['PA0', 'PA1'],
            observe: board => (pin, mode, high) => {
                assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
                const scl = board.readPin('PA0'), sda = board.readPin('PA1');
                if (trace.at(-1)?.scl !== scl || trace.at(-1)?.sda !== sda)
                    trace.push({scl, sda, time: Number(board.getTime()) / 1000});
            }
        });
        assert.match(output, /(?:CALENDAR OK|I2C[- ]OK)/, card.id + ' ' + JSON.stringify(output));
        const frames = clockFrames(trace, true);
        // The rejected 2023 date must produce no write. The valid date starts
        // at the seconds register and writes all seven fields in one frame.
        assert.deepEqual(frames.map(frame => frame.values), [
            [0xd0, 0, 0x59, 0x58, 0x23, 5, 0x29, 0x02, 0x24],
            [0xd0, 0],
            [0xd1, 0x59, 0x58, 0x23, 5, 0x29, 0x02, 0x24]
        ]);
        assert.ok(frames[0].stop !== undefined);
        assert.equal(frames[2].repeated, true);
        assert.deepEqual(frames.map(frame => frame.ack), [
            [0,0,0,0,0,0,0,0,0], [0,0], [0,0,0,0,0,0,0,1]
        ]);
        assert.equal(board.getDeviceState('rtc').date, 29);
        console.log(card.id, firmware.length, 'bytes passed');
    }
}
