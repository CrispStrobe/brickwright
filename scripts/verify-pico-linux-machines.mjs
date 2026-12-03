// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {stripVTControlCharacters} from 'node:util';
import {libraryMedia, openLibraryXv6} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {picoBasicConsoleSpec} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {catalogConfig, lesson, runCases, withMachine} from './machine-cli-harness.mjs';

const resultLine = value => new RegExp(`(?:^|\\n) *${value} *(?:$|\\n)`);

async function withTerminal (runner, exercise) {
    const terminal = runner.terminal;
    assert.equal(typeof terminal?.send, 'function');
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let text = '';
    const unsubscribe = terminal.subscribe(bytes => {
        text += decoder.decode(bytes, {stream: true}).replace(/\r/g, '');
    });
    try {
        await exercise(() => stripVTControlCharacters(text), line => terminal.send(encoder.encode(line + '\r')));
    } catch (error) {
        throw new Error(`${error.message}\nTerminal tail:\n${text.slice(-1200)}`, {cause: error});
    } finally {
        unsubscribe();
    }
}

async function checkPico (id, dialect, {timeout, library} = {}) {
    const config = await catalogConfig(id);
    const code = dialect === 'piccolo' ? 'print 7*8' : 'PRINT 7*8';
    const startTime = performance.now();
    let startupSeconds;
    await withMachine(config, async ({runner, request, wait}) => {
        assert.equal(request.picoBasicConsole, dialect);
        assert.equal(runner.terminal?.kind, 'pico');
        await withTerminal(runner, async (output, send) => {
            await wait(() => output().includes(picoBasicConsoleSpec(dialect).banner) &&
                resultLine(56).test(output()), 'the interpreter banner and Code result 56');
            startupSeconds = ((performance.now() - startTime) / 1000).toFixed(1);
            assert.doesNotMatch(output(), /Corrupted dir pair|Unable to locate LittleFS image/i);
            const start = output().length;
            send('RUN');
            await wait(() => resultLine(56).test(output().slice(start)), '56 after a second RUN from Controller');
        });
    }, opts => runMachineConfig(config, {...opts, picoBasicSource: code, picoBasicLibrary: library}), timeout);
    return `pinned firmware ran the Code worksheet in ${startupSeconds} s and responded to RUN from Controller`;
}

const cases = {
    picobb: () => checkPico('picobb-rp2040', 'bbc'),
    crispbasic: () => checkPico('picobb-rp2040', 'bbc', {library: 'crispbasic'}),
    piccolo: () => checkPico('piccolobasic-rp2040', 'piccolo'),
    stefan: () => checkPico('stefan-basic-rp2040', 'stefan', {timeout: 120_000}),
    'linux-riscv': async () => {
        const config = lesson('lesson-linux-riscv32');
        await withMachine(config, async ({runner, request, wait}) => {
            assert.ok(request.linuxInitrd?.length && request.linuxSnapshot?.length);
            await withTerminal(runner, async (output, send) => {
                await wait(() => /bwb#\s*$/.test(output()), 'the Linux shell');
                const start = output().length;
                send('uname -a');
                await wait(() => /Linux [^\n]+riscv32 GNU\/Linux/.test(output().slice(start)) &&
                    /bwb#\s*$/.test(output()), 'uname followed by a fresh prompt');
            });
        });
        return 'the real Linux guest reported riscv32 GNU/Linux over its Controller terminal';
    },
    xv6: async () => {
        const item = libraryMedia.find(row => row.id === 'xv6-x86');
        assert.ok(item, 'Missing the xv6 Machines entry.');
        const prompt = /\n\$ $/;
        const withShell = async (file, exercise) => {
            const {config, fetcher} = await openLibraryXv6(item, file, AbortSignal.timeout(30_000));
            await withMachine(config, async ({runner, request, wait}) => {
                assert.ok(request.i80386Media?.filesystem?.length);
                assert.equal(runner.terminal?.kind, 'xv6');
                await withTerminal(runner, async (output, send) => {
                    await wait(() => /init: starting sh/.test(output()) && prompt.test(output()), 'the xv6 shell');
                    const command = async (line, expected) => {
                        const start = output().length;
                        send(line);
                        await wait(() => prompt.test(output().slice(start)), `the prompt after ${line}`);
                        if (expected) assert.match(output().slice(start), expected, `xv6 output for ${line}`);
                    };
                    await exercise(runner, request.i80386Media.filesystem, command);
                });
            }, opts => runMachineConfig(config, {...opts, ...(fetcher && {fetcher})}), 120_000);
        };

        let capture;
        let saved;
        const marker = 'BWCLI_XV6';
        const expected = new RegExp(`\\n${marker}\\n`);
        await withShell(null, async (runner, stock, command) => {
            const original = stock.slice();
            await command('bwlesson', /\nreceived 42\nchild reaped\n/);
            await command(`echo ${marker} | cat`, expected);
            await command('mkdir bwcli');
            await command('ls', /^bwcli +1 +\d+ +\d+$/m);
            await command(`echo ${marker} > bwcli/note`);
            await command('cat bwcli/note', expected);
            capture = runner.captureXv6Filesystem;
            saved = capture();
            assert.equal(saved.length, original.length);
            assert.notDeepEqual(saved, original, 'The filesystem should contain the guest writes.');
            assert.deepEqual(stock, original, 'The published filesystem input must stay unchanged.');
        });
        assert.throws(capture, /machine session has ended/);

        await withShell(new Blob([saved]), async (runner, restored, command) => {
            assert.deepEqual(restored, saved);
            await command('cat bwcli/note', expected);
            await command('rm bwcli/note');
            await command('cat bwcli/note', /cat: cannot open bwcli\/note/);
        });
        return 'COM1 ran the fork/pipe lesson, piped shell output, created a directory and saved a file, then reopened and removed it';
    }
};

await runCases('scripts/verify-pico-linux-machines.mjs', cases);
