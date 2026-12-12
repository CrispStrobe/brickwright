// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {createElectronMachine} from '../overlay/scratch-gui/src/lib/bw-basic/electron-machine.js';

function fixture () {
    // Tiny original test program. CLI then JMP to itself. On interrupt,
    // increment zero page, acknowledge both sources and return.
    const os = new Uint8Array(16384);
    const basic = new Uint8Array(16384);
    os.set([0x58, 0x4c, 1, 0xc0]);
    os.set([0xe6, 0x40, 0xa9, 0x30, 0x8d, 5, 0xfe, 0x40], 0x100);
    os.set([0, 0xc0, 0, 0xc1], 0x3ffc);
    basic[0] = 42;
    return createElectronMachine({os, basic});
}

const pixel = ({width, data}, x, y) => {
    const offset = (x + y * width) * 4;
    assert.equal(data[offset + 3], 255);
    return (data[offset] + 2 * data[offset + 1] + 4 * data[offset + 2]) / 255;
};

test('Electron reset fetches OS vectors, protects both ROMs and obeys ULA paging', () => {
    const basic = new Uint8Array(16384);
    for (const os of [new Uint8Array(16383), new Uint8Array(16385), basic.buffer, null]) {
        assert.throws(() => createElectronMachine({os, basic}), /16 KiB/);
        assert.throws(() => createElectronMachine({os: basic, basic: os}), /16 KiB/);
    }
    const {cpu, read, write, ram} = fixture();
    assert.equal(cpu.pc, 0xc000);
    assert.equal(ram.length, 32768);
    for (const address of [0x7fff, 0x8000, 0xc000, 0xfffd]) write(address, 123);
    assert.equal(read(0x7fff), 123);
    assert.equal(read(0xc000), 0x58);
    assert.equal(read(0xfffd), 0xc0);
    assert.equal(read(0x8000), 42);
    for (const [page, value] of [[0, 42], [9, 0], [11, 42], [12, 255], [0, 255], [8, 0], [10, 42]]) {
        write(0xfef5, page);
        assert.equal(read(0x8000), value);
    }
    assert.equal(fixture().ram[0x7fff], 0);
});

test('Clock and display events latch while masked and IRQ enters and leaves the real CPU stack', () => {
    const {cpu, read, write, step, ram, advance} = fixture();
    assert.equal(read(0xfe70) & 2, 2);
    assert.equal(read(0xfe00) & 2, 0);
    assert.equal(step(), 2);
    const stack = cpu.s;
    advance(12799 - cpu.cycles);
    assert.equal(read(0xfe00) & 13, 0);
    advance(1);
    assert.equal(read(0xfe00) & 13, 8);
    write(0xfe00, 12);
    assert.equal(read(0xfe00) & 13, 9);
    assert.equal(step(), 7);
    assert.equal(cpu.pc, 0xc100);
    assert.equal(cpu.s, stack - 3);
    for (let i = 0; i < 4; i++) step();
    assert.equal(cpu.pc, 0xc001);
    assert.equal(cpu.s, stack);
    assert.equal(ram[0x40], 1);
    assert.equal(read(0xfe00) & 13, 0);
    advance(32768 - cpu.cycles);
    assert.equal(read(0xfe00) & 13, 5);
    advance(40000);
    assert.equal(read(0xfe00) & 13, 13);
    write(0xfe05, 16);
    assert.equal(read(0xfe00) & 13, 9);
    assert.throws(() => advance(-1));
    assert.throws(() => advance(0.5));
    assert.throws(() => advance(Number.MAX_SAFE_INTEGER));
});

test('Screen decodes interleaved colour planes, downward bytes, origin wrap and text gaps', () => {
    const {write, ram, render} = fixture();
    write(0xfe07, 5 << 3);
    write(0xfe08, 0x73);
    write(0xfe09, 0x31);
    write(0xfe02, 0xff);
    write(0xfe03, 0x3f); // start at $7FC0
    ram[0x7fc0] = 0x35; // 00, 01, 10, 11
    ram[0x7fc1] = 0x88;
    ram[0x5800] = 0x88;
    const frame = render();
    assert.deepEqual([0, 1, 2, 3].map(x => pixel(frame, x, 0)), [0, 1, 3, 7]);
    assert.equal(pixel(frame, 0, 1), 7);
    assert.equal(pixel(frame, 32, 0), 7);
    write(0xfe07, 6 << 3);
    write(0xfe03, 0x30);
    write(0xfe02, 0);
    write(0xfe08, 0x11);
    write(0xfe09, 0x11);
    ram.fill(255, 0x6000);
    const text = render();
    assert.deepEqual([7, 8, 9, 10].map(y => pixel(text, 0, y)), [7, 0, 0, 7]);
    assert.throws(() => write(0xfe07, 7 << 3), /mode 7/);
});

// Seven independent, normalized frame digests from the board reference run.
// https://github.com/CrispStrobe/bw-board/blob/02f1caed17172e2cb2cd365e937b678ab408aa06/test/fixtures/electron-reference.json
const frameDigests = [
    '656006c84d14173e3b34c1962b046a679bbad772596d3a7b89250d2ef6475676',
    '30ccb6792f81dd0c380c55dae3858c9f027cd0eb23e27ca50d06575bdafee78b',
    'ed9c5d4d1e23a0667e31f55c7904002acbfc4154727172417cb4295dfe395581',
    '2b24e65b8ffc8b7ede897b8bcd2c6f0f4a21b6757c9b4b4ed3cd8d487b90512c',
    '1642a38147e30e83aa14e0f4ed5ebcb6e922443879b2c21153d2287f6c0e2881',
    '695e835809dbc85862aa54143771a918134d8256095fcbb26a5682780eabc3b6',
    '5ac10c14e9788fb18cc84330ad02e79b6bb26d30ba3d68eda1278e9d3874042d'
];

function checkRaster (mode, ram, render) {
    let seed = 17;
    for (let address = [0x3000, 0x3000, 0x3000, 0x4000, 0x5800, 0x5800, 0x6000][mode]; address < ram.length; address++) {
        seed = (25173 * seed + 13849) & 65535;
        ram[address] = seed >> 8;
    }
    const frame = render();
    const active = new Uint8Array(frame.width * (frame.height === 250 ? 200 : 256));
    let i = 0;
    for (let y = 0; y < frame.height; y++) {
        if (frame.height === 250 && y % 10 >= 8) continue;
        for (let x = 0; x < frame.width; x++) active[i++] = pixel(frame, x, y);
    }
    assert.equal(createHash('sha256').update(active).digest('hex'), frameDigests[mode], 'MODE ' + mode);
}

// Optional qualification with separate, locally supplied images. Only the
// console line input is automated. The firmware draws and services its IRQs.
test('Electron OS and BASIC II boot, draw in every mode and advance TIME without keyboard input',
    {skip: !process.env.ELECTRON_ROMS}, async () => {
        const [os, basic] = await Promise.all(['os.rom', 'basic.rom'].map(
            name => readFile(join(process.env.ELECTRON_ROMS, name))));
        const {cpu, step, render, ram} = createElectronMachine({os, basic});
        const word = at => ram[at] + 256 * ram[at + 1];
        function prompt (command) {
            if (command) {
                const block = cpu.x + 256 * cpu.y;
                assert.ok(command.length <= ram[block + 2]);
                ram.set(Buffer.from(command + '\r', 'ascii'), word(block));
                cpu.y = command.length;
                cpu.p &= ~1;
                cpu.pc = word(0x101 + cpu.s) + 1;
                cpu.s += 2;
            }
            let output = '';
            const start = cpu.cycles;
            while (cpu.cycles - start < 3000000) {
                if (cpu.pc === 0xfff1 && cpu.a === 0) return output;
                if (cpu.pc === word(0x20e)) output += String.fromCharCode(cpu.a);
                step();
            }
            assert.fail('No BASIC prompt after ' + (command || 'power-on'));
        }
        assert.match(prompt(), /Acorn Electron.*BASIC.*>$/s);
        assert.match(prompt('PRINT PAGE'), /3584\s*>$/);
        const start = cpu.cycles;
        assert.match(prompt('TIME=0:REPEAT UNTIL TIME>=100:PRINT TIME'), /100\s*>$/);
        assert.ok(Math.abs(cpu.cycles - start - 2000000) < 100000);
        const mono = [0, 7];
        const four = [0, 1, 3, 7];
        const sixteen = Array.from({length: 16}, (_, i) => i & 7);
        for (const [mode, palette] of [mono, four, sixteen, mono, mono, four, mono].entries()) {
            const command = 'MODE ' + mode + ':FOR I%=0 TO ' + (palette.length - 1) +
                ':COLOUR 128+I%:PRINT " ";:NEXT';
            assert.match(prompt(command), />$/);
            const frame = render();
            assert.equal(frame.width, [640, 320, 160, 640, 320, 160, 320][mode]);
            assert.equal(frame.height, mode === 3 || mode === 6 ? 250 : 256);
            assert.deepEqual(palette.map((_, i) => pixel(frame, 8 * i, 0)), palette);
            if (mode === 2) prompt('FOR I%=0 TO 7:VDU 19,I%+8,I%,0,0,0:NEXT');
            checkRaster(mode, ram, render);
        }
        assert.match(prompt('MODE 1:VDU 19,1,4,0,0,0:COLOUR 129:PRINT " "'), />$/);
        assert.equal(pixel(render(), 0, 0), 4);
    });
