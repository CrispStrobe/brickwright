// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {openAsBlob} from 'node:fs';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {localDosboxMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-dosbox.js';
import {minixCompilerDisk, openMinixCompilerDisk} from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {debugWindow, runCases, withMachine} from './machine-cli-harness.mjs';

const [path, ...requested] = process.argv.slice(2);
assert.ok(path, 'Usage: node scripts/verify-minix-native-cc.mjs hd-64MB.img.gz|minix204.img [original|edited|persisted] …');

async function withMinix ({config, fetcher}, exercise) {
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
                await wait(() => {
                    if (value.test(screen())) return true;
                    // Advance guest time without depending on the GUI frame rate.
                    target.runFor(100_000_000);
                    return value.test(screen());
                }, label);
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
                    target.runFor(30_000_000);
                }
            }
        };
        await observe(/login:\s*$/m, 'the MINIX login');
        await send('root');
        await observe(/^#$/m, 'the root shell');
        const command = async (line, expected, label) => {
            await send(line);
            await observe(expected, label);
        };
        await exercise({runner, target, command});
    }, opts => runMachineConfig(config, {...opts, fetcher}), 120_000);
}

const source = multiplier => `int main() { return 6 * ${multiplier}; }`;

async function compile ({command}, multiplier, expected, directory = '/tmp') {
    await command(`cd ${directory} && echo '${source(multiplier)}' > demo.c && echo source-ready`,
        /^source-ready$/m, 'the newly typed C file');
    await command('cc demo.c -o demo && ./demo; echo result-$?',
        new RegExp(`^result-${expected}$`, 'm'), 'the native C program exit status');
}

async function verifyBuild (launch, multiplier, expected) {
    await withMinix(launch, shell => compile(shell, multiplier, expected));
    return `the real MINIX cc compiled and linked the Controller input and the program exited ${expected}`;
}

async function verifyPersistence (release) {
    let snapshot;
    await withMinix(release, async shell => {
        await compile(shell, 7, 42, '/');
        await shell.command('sync && echo disk-ready', /^disk-ready$/m, 'the flushed MINIX disk write');
        shell.runner.pause();
        snapshot = await shell.target.snapshotAtaMaster();
        assert.ok(!snapshot.refused, snapshot.refused?.reason);
    });
    assert.equal(snapshot.schema, 'bw.i80386-master-hdd-copy.v1');
    assert.equal(snapshot.byteLength, minixCompilerDisk.size);
    assert.notEqual(snapshot.sha256, minixCompilerDisk.sha256, 'The guest must have written the disk.');
    assert.equal(await sha256Hex(snapshot.bytes), snapshot.sha256);
    const {cylinders, heads, sectors} = snapshot.geometry;
    const fileName = 'minix-session.img';
    const confText = `[autoexec]\nimgmount c ${fileName} -size 512,${sectors},${heads},${cylinders} -t hdd -fs none\nboot -l c\n`;
    const config = localDosboxMachine({confText, fileName, byteLength: snapshot.byteLength});
    const fetcher = ref => {
        assert.equal(ref.url, config.slots.hdd.url);
        return {bytes: snapshot.bytes, sha256: snapshot.sha256};
    };
    await withMinix({config, fetcher}, async ({command}) => {
        await command('cd / && cat demo.c', /^int main\(\) \{ return 6 \* 7; \}$/m, 'the saved C source');
        await command('./demo; echo saved-$?', /^saved-42$/m, 'the saved executable');
        await compile({command}, 8, 48, '/');
    });
    return 'a fresh AT boot recovered the saved source and executable, then compiled and ran the edited program';
}

const original = await openAsBlob(path);
const release = await openMinixCompilerDisk(original);
const {bytes} = await release.fetcher(release.config.slots.hdd);
const prepared = new Blob([bytes]);
await runCases('scripts/verify-minix-native-cc.mjs', {
    original: () => verifyBuild(release, 7, 42),
    edited: async () => verifyBuild(await openMinixCompilerDisk(prepared), 8, 48),
    persisted: () => verifyPersistence(release)
}, requested.length ? requested : ['original', 'edited']);
