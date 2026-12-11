// SPDX-License-Identifier: BSD-3-Clause
// Optional data capture from an external, pinned ElkJS checkout. No ROM,
// network requests, patches to the emulator or external code in the app.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const ElkJs = {};
const context = {ElkJs, XMLHttpRequest: class { open() {} send() {} },
    document: {getElementById: () => ({getContext: () => ({
        createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData() {}
    })})}};
for (const [file, hash] of Object.entries({
    processor: '99a7162784d35f7d33d556d431d9061e8451d9cb15a98eb693c7433480b44777',
    memory: '879075b14e95372883c05f8c56e7ea0b1c0f51bde4738a36662c19718f8d8994',
    sheila: 'ec0a2fdf5a29a765f8170f188c5802b67ae3457ea70dcac452e0a57402aac882',
    display: 'f1bc47822b79d254689c5a4afaa39ba51fa9cba790161976e721b65e6214fcf6'
})) {
    const source = readFileSync(join(process.argv[2], file + '.js'), 'utf8').replaceAll('\r\n', '\n');
    assert.equal(createHash('sha256').update(source).digest('hex'), hash);
    runInNewContext(source, context);
}

function measure(mode) {
    const sheila = ElkJs.Sheila(), memory = ElkJs.Memory({sheila});
    const display = ElkJs.Display({sheila, memory});
    const processor = ElkJs.Processor({sheila, memory, display});
    processor.initialise();
    sheila.write(0xfe07, mode << 3);
    sheila.write(0xfe00, 8);
    // LDA #85 / STA &6000 / JMP &2000. Interrupt paints a second
    // location, acknowledges the timer and returns to the main loop.
    const ram = new Uint8Array(32769);
    ram.set([0xa9,85,0x8d,0,0x60,0x4c,0,0x20], 1 + 0x2000);
    ram.set([0xa9,32,0x8d,5,0xfe,0x8d,1,0x60,0x40], 1 + 0x2100);
    memory.loadSnapshot(ram, 0, ram.length);
    processor.loadSnapshot([0,0x20,0,0,0xfd,0,0x20], 0);
    let writes = 0, irqLine, ackLine;
    const read = memory.readmem, write = memory.writemem;
    memory.readmem = (address, direct) =>
        address === 0xfffe ? 0 : address === 0xffff ? 0x21 : read(address, direct);
    memory.writemem = (address, value) => {
        if (address === 0x6000) writes++;
        if (address === 0x6001) irqLine = display.beamRow;
        if (address === 0xfe05) ackLine = display.beamRow;
        write(address, value);
    };
    const counts = [];
    display.startFrame();
    for (let row = 0; row < 104; row++) {
        display.startRow();
        processor.runCode();
        display.processRow();
        if (row < 12 || row >= 98) counts.push(writes);
        // Supply the same nominal timer edge to both models. This probe
        // measures handling of an injected event, not the ROM clock.
        if (row === 99) sheila.trigger_rtc();
    }
    assert.ok(!sheila.interrupt);
    assert.equal(memory.readmem(0x6001, true), 32);
    return {mode, counts, irqLine, ackLine};
}
console.log(JSON.stringify(Array.from({length: 7}, (_, mode) => measure(mode))));
