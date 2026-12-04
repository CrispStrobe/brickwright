// SPDX-License-Identifier: BSD-3-Clause
import {createM68kMachine} from 'bw-board';

let machine;
let scheduled = false;
const input = [];
let output = [];

function tick () {
    try {
        const pending = input.length;
        while (input.length && machine.sendSerial(input[0])) input.shift();
        if (pending !== input.length) self.postMessage({type: 'drained', count: pending - input.length});
        machine.runFor(20000);
        if (output.length) {
            const bytes = Uint8Array.from(output);
            output = [];
            self.postMessage({type: 'serial', bytes}, [bytes.buffer]);
        }
        setTimeout(tick, 8);
    } catch (error) {
        self.postMessage({type: 'error', message: error.message});
    }
}

self.onmessage = async ({data}) => {
    try {
        switch (data.type) {
        case 'boot': {
            const {default: createCpu} = await import(/* webpackIgnore: true */ data.moduleUrl);
            machine = await createM68kMachine(createCpu, {rom: data.rom, onSerial: byte => output.push(byte)});
            self.postMessage({type: 'ready'});
            break;
        }
        case 'run':
            if (machine && !scheduled) {
                scheduled = true;
                tick();
            }
            break;
        case 'input':
            for (const byte of data.bytes) input.push(byte);
            break;
        case 'reset':
            if (input.length) self.postMessage({type: 'drained', count: input.length});
            input.length = 0;
            output = [];
            machine.reset();
            break;
        }
    } catch (error) {
        self.postMessage({type: 'error', message: error.message});
    }
};
