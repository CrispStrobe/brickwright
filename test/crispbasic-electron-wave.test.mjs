// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {basicIIAssets} from '../scripts/package-electron-basic-ii.mjs';
import {basicIIEditions, loadBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii.js';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {createElectronMachine} from '../overlay/scratch-gui/src/lib/bw-basic/electron-machine.js';

// Encode just the instructions used by the BASIC II plotter. Resolve the
// shipped labels and use a sample table that straddles a page boundary.
const code = 0x2b70;
const row = code + 128;
function assemble (source) {
    const ops = {
        'ASL A': 0x0a, 'LSR A': 0x4a, TYA: 0x98, TXA: 0x8a, TAX: 0xaa, PHA: 0x48, PLA: 0x68,
        INX: 0xe8, SEC: 0x38, CLC: 0x18, RTS: 0x60,
        'LDY #': 0xa0, 'LDX #': 0xa2, 'LDA #': 0xa9, 'AND #': 0x29, 'CMP #': 0xc9,
        STY: 0x84, LDA: 0xa5, STA: 0x85, ORA: 0x05, ADC: 0x65, CPX: 0xe4, INC: 0xe6, DEC: 0xc6,
        BNE: 0xd0, BEQ: 0xf0, BCC: 0x90, BCS: 0xb0
    };
    const labels = new Map();
    const branches = new Map();
    const bytes = [];
    const word = (opcode, address) => bytes.push(opcode, address & 255, address >> 8);
    for (const raw of source.split(/[:\n]/)) {
        const line = raw.replace(/^\.(\w+%) /, (_, label) => {
            assert.ok(!labels.has(label));
            labels.set(label, bytes.length);
            return '';
        });
        const [op, arg] = line.split(' ');
        if (op === 'JSR') word(0x20, parseInt(arg.slice(1), 16));
        else if (op === 'JMP') {
            assert.ok(labels.has(arg));
            word(0x4c, code + labels.get(arg));
        } else if (/^LDA row%(\+1)?,X$/.test(line)) word(0xbd, row + Number(arg.includes('+1')));
        else if (Object.hasOwn(ops, line)) bytes.push(ops[line]);
        else if (arg.startsWith('#')) bytes.push(ops[op + ' #'], Number(arg.slice(1)));
        else if (arg.startsWith('&')) bytes.push(ops[op], parseInt(arg.slice(1), 16));
        else {
            branches.set(bytes.length + 1, arg);
            bytes.push(ops[op], 0);
        }
    }
    assert.ok(bytes.length <= row - code);
    for (const [at, label] of branches) {
        const displacement = labels.get(label) - at - 1;
        assert.ok(displacement >= -128 && displacement <= 127);
        bytes[at] = displacement & 255;
    }
    assert.ok(bytes.every(value => Number.isInteger(value) && value >= 0 && value <= 255));
    return bytes;
}

async function galleryWaves () {
    const {files} = await basicIIAssets();
    const base = 'https://localhost/';
    const assets = new Map([...files].map(([path, bytes]) => [base + 'static/crispbasic/' + path, bytes]));
    const options = {base, fetcher: url => {
        assert.ok(assets.has(url.href), url.href);
        return new Response(assets.get(url.href));
    }};
    let common;
    for (const language of ['en', 'de']) {
        for (const kind of ['standalone', 'visit']) {
            const read = suffix => loadBasicII(basicIIEditions.find(item => item.id === 'biorhythms' &&
                item.language === language && item.kind === kind + suffix), options);
            const [basic, trial] = await Promise.all([read(''), read('6502')]);
            assert.equal(tokenizeBasicII(basic, 1).length - tokenizeBasicII(trial, 1).length, 252);
            const body = trial.replace(/^\d+/gm, '').split('[OPT i%\n')[1].split('\n]')[0];
            const waves = {
                code: assemble(body),
                rows: [...trial.matchAll(/\$row%="([^"]+)"/g)].map(m => Buffer.from(m[1])),
                heights: [...basic.matchAll(/wave\$="(\d+)"/g)].map(m => m[1].match(/.../g).map(Number))
            };
            if (common) assert.deepEqual(waves, common);
            common = waves;
        }
    }
    assert.deepEqual(common.heights.map(list => list.length), [23, 28, 33]);
    return common;
}

test('NMOS executes the packaged BIORHYTHMS plotter at every phase and both clipped edges', async t => {
    const waves = await galleryWaves();
    const os = new Uint8Array(16384);
    os.set([0x20, code & 255, code >> 8]); // JSR code%
    os[0x3fee] = 0x60; // OSWRCH returns
    os.set([0xa2, 0xff, 0x60], 0x3ff4); // OSBYTE overwrites X
    os.set([0, 0xc0], 0x3ffc);
    const {cpu, ram, step} = createElectronMachine({os, basic: new Uint8Array(16384)});
    ram.set(waves.code, code);
    const stack = cpu.s;
    let calls = 0;
    let points = 0;
    for (const [index, heights] of waves.heights.entries()) {
        const period = heights.length;
        ram.set(waves.rows[index], row);
        function plot (zoom, elapsed, remaining, paced) {
            const left = -Math.min(zoom, elapsed);
            const right = Math.min(zoom, remaining);
            const initial = Math.floor(640 + left * 540 / zoom);
            ram.set([initial & 255, initial >> 8, Math.floor(540 / zoom), zoom === 7 ? (left + 7) % 7 : 128,
                right - left + 1, paced ? 255 : 0], 0x70);
            cpu.pc = 0xc000;
            cpu.x = 2 * ((elapsed + left) % period);
            cpu.y = 2 * period;
            const expected = [];
            for (let offset = left; offset <= right; offset++) {
                const x = Math.floor(640 + offset * 540 / zoom);
                const y = heights[(elapsed + offset) % period];
                expected.push(25, offset === left ? 4 : 5, x & 255, x >> 8, y & 255, y >> 8);
                if (paced) expected.push(256 + 19);
                points++;
            }
            const actual = [];
            for (let i = 0; cpu.pc !== 0xc003 && i < 6000; i++) {
                if (cpu.pc === 0xffee) actual.push(cpu.a);
                if (cpu.pc === 0xfff4) actual.push(256 + cpu.a);
                step();
            }
            assert.equal(cpu.pc, 0xc003);
            assert.equal(cpu.s, stack);
            assert.deepEqual(actual, expected, JSON.stringify({period, zoom, elapsed, remaining, paced}));
            calls++;
        }
        for (const zoom of [7, 15, 30]) {
            for (const paced of [false, true]) {
                for (let phase = 0; phase < period; phase++) plot(zoom, zoom + phase, zoom, paced);
                for (let days = 0; days < zoom; days++) {
                    plot(zoom, days, zoom, paced);
                    plot(zoom, 3652058 - days, days, paced);
                }
                // When the start itself falls near 31/12/9999, the
                // calendar can clip both edges, down to a single point.
                for (let elapsed = 0; elapsed < zoom; elapsed++) {
                    for (let remaining = 0; remaining < zoom; remaining++) {
                        plot(zoom, elapsed, remaining, paced);
                    }
                }
            }
        }
    }
    t.diagnostic(JSON.stringify({bytes: waves.code.length, calls, points}));
});
