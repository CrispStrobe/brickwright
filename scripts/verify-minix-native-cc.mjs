// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {openAsBlob} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {minixCompilerDisk, openMinixCompilerDisk} from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {debugWindow, runCases, withMachine} from './machine-cli-harness.mjs';

const [path, ...extra] = process.argv.slice(2);
assert.ok(path && !extra.length, 'Usage: node scripts/verify-minix-native-cc.mjs hd-64MB.img.gz|minix204.img');

async function compile ({config, fetcher}, multiplier, expected) {
    await withMachine(config, async ({runner, request, wait}) => {
        assert.equal(request.slotId, 'hdd');
        assert.equal(request.bytes.length, minixCompilerDisk.size);
        assert.equal(typeof runner.keyIn, 'function');
        const target = debugWindow.__benchTarget;
        assert.ok(target, 'Missing the AT Controller video target.');
        const screen = () => {
            const bytes = target.readMem('mem', 0xb8000, 4000);
            return Array.from({length: 25}, (_, row) => {
                const chars = Array.from({length: 80}, (_, col) => bytes[2 * (row * 80 + col)] || 32);
                return String.fromCharCode(...chars).trim();
            }).join('\n');
        };
        const observe = async (value, label) => {
            try {
                await wait(() => value.test(screen()), label);
            } catch (error) {
                throw new Error(`${error.message}\nVGA:\n${screen()}`, {cause: error});
            }
        };
        const send = async line => {
            for (const char of line + '\r') {
                const scans = asciiToScancodes(char.charCodeAt(0));
                assert.ok(scans.length, `Unsupported key: ${char}`);
                for (const scan of scans) {
                    runner.keyIn(scan);
                    await delay(12);
                }
            }
        };
        await observe(/login:\s*$/m, 'the MINIX login');
        await send('root');
        await observe(/^#$/m, 'the root shell');
        await send(`cd /tmp && echo 'int main() { return 6 * ${multiplier}; }' > demo.c && echo source-ready`);
        await observe(/^source-ready$/m, 'the newly typed C file');
        await send('cc demo.c -o demo && ./demo; echo result-$?');
        await observe(new RegExp(`^result-${expected}$`, 'm'), 'the native C program exit status');
    }, opts => runMachineConfig(config, {...opts, fetcher}), 120_000);
    return `the real MINIX cc compiled and linked the Controller input and the program exited ${expected}`;
}

const original = await openAsBlob(path);
const release = await openMinixCompilerDisk(original);
const {bytes} = await release.fetcher(release.config.slots.hdd);
const prepared = new Blob([bytes]);
await runCases('scripts/verify-minix-native-cc.mjs', {
    original: () => compile(release, 7, 42),
    edited: async () => compile(await openMinixCompilerDisk(prepared), 8, 48)
}, []);
