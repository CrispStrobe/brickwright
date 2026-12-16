// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {openAsBlob} from 'node:fs';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {captureMinixCompilerDisk, minixCompilerDisk, openMinixCompilerDisk, openMinixSavedCompilerDisk}
    from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {debugWindow, runCases, withMachine} from './machine-cli-harness.mjs';
import {readMinixConsolePage} from './minix-console-page.mjs';

const requested = process.argv.slice(2);
const path = requested[0]?.startsWith('--') ? undefined : requested.shift();

async function withMinix ({config, fetcher}, exercise) {
    // The pinned publisher disk can spend more than two minutes in multiuser
    // startup on a loaded host. Wait only until the expected VGA state arrives.
    await withMachine(config, async ({runner, request, wait}) => {
        assert.equal(request.slotId, 'hdd');
        assert.equal(request.bytes.length, minixCompilerDisk.size);
        assert.equal(typeof runner.keyIn, 'function');
        const target = debugWindow.__benchTarget;
        assert.ok(target, 'Missing the AT Controller video target.');
        const screen = () => readMinixConsolePage(target);
        const observe = async (value, label) => {
            try {
                await wait(() => {
                    if (value.test(screen())) return true;
                    // Advance guest time without depending on the GUI frame rate.
                    target.runFor(100_000_000);
                    return value.test(screen());
                }, label);
            } catch (error) {
                throw new Error(`${error.message}\nGuest clock: ${target.timeNs()} ns\nVGA:\n${screen()}`,
                    {cause: error});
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
        await exercise({runner, command});
    }, opts => runMachineConfig(config, {...opts, fetcher}), 220_000);
}

const source = multiplier => `int main() { return 6 * ${multiplier}; }`;

async function writeSource ({command}, multiplier, directory) {
    await command(`cd ${directory} && echo '${source(multiplier)}' > demo.c && echo source-ready`,
        /^source-ready$/m, 'the newly typed C file');
}

async function compile (shell, multiplier, expected, directory = '/tmp') {
    await writeSource(shell, multiplier, directory);
    await shell.command('cc demo.c -o demo && ./demo; echo result-$?',
        new RegExp(`^result-${expected}$`, 'm'), 'the native C program exit status');
}

async function verifyBuild (launch, multiplier, expected) {
    await withMinix(launch, shell => compile(shell, multiplier, expected));
    return `the real MINIX cc compiled and linked the Controller input and the program exited ${expected}`;
}

async function verifyPersistence (release, {rebuild = false} = {}) {
    let savedImage;
    await withMinix(release, async shell => {
        await assert.rejects(captureMinixCompilerDisk(shell.runner), /shutdown -h now/);
        await writeSource(shell, 7, '/');
        await shell.command('cc demo.c -o demo && ./demo; echo result-$?',
            /^result-42\n\n*#$/m, 'exit 42 and the returned MINIX shell prompt');
        await shell.command('shutdown -h now', /^[a-z]*d0(?:p\d+)?>$/mi, 'the MINIX boot monitor after shutdown');
        savedImage = await captureMinixCompilerDisk(shell.runner);
    });
    assert.notEqual(await sha256Hex(savedImage), minixCompilerDisk.sha256, 'The guest must have written the disk.');
    console.error('MINIX returned 42 and halted cleanly. The Controller disk passed verification.');
    const reopened = await openMinixSavedCompilerDisk(new Blob([savedImage]));
    await withMinix(reopened, async ({command}) => {
        await command('cd / && cat demo.c', /^int main\(\) \{ return 6 \* 7; \}$/m, 'the saved C source');
        await command('./demo; echo saved-$?', /^saved-42$/m, 'the saved executable');
        console.error('The fresh boot recovered the saved source and ran the saved executable with exit status 42.');
        if (rebuild) {
            await command(`cd / && echo '${source(8)}' > demo.c && cc demo.c -o demo && ./demo; echo result-$?`,
                /^result-48$/m, 'exit 48 from the edited program on the reopened disk');
        }
    });
    return rebuild ? 'the reopened disk also compiled and ran the edited program' :
        'a fresh AT boot recovered the saved source and executable';
}

async function prepareCompilerDisk () {
    assert.ok(path, 'Pass the MINIX compiler disk as the first argument (hd-64MB.img.gz or minix204.img).');
    const release = await openMinixCompilerDisk(await openAsBlob(path));
    const {bytes} = await release.fetcher(release.config.slots.hdd);
    return {release, prepared: new Blob([bytes])};
}

let preparation;
const prepare = () => preparation ??= prepareCompilerDisk();
const showInventory = requested.includes('--list') || requested.includes('--help');
const hasSelection = requested.some(value => !value.startsWith('--'));
const argv = showInventory || hasSelection ? requested : [...requested, 'original', 'edited'];
await runCases('scripts/verify-minix-native-cc.mjs [compiler-disk]', {
    original: async () => verifyBuild((await prepare()).release, 7, 42),
    edited: async () => verifyBuild(await openMinixCompilerDisk((await prepare()).prepared), 8, 48),
    reopened: async () => verifyPersistence((await prepare()).release),
    persisted: async () => verifyPersistence((await prepare()).release, {rebuild: true})
}, argv);
