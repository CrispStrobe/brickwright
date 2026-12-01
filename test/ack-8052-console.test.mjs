// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createAck8052Bench} from '../overlay/scratch-gui/static/emu8052/bench.mjs';
import createCore from '../overlay/scratch-gui/static/emu8052/core.mjs';
import {ackInAppRoutes, ackRouteFor} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runAck8052Worker} from '../overlay/scratch-gui/src/lib/bw-lang/ack-8052.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';

const programs = {
    c: ['c', '#include <stdio.h>\nint main(void) { int n=6; if(n*7==42) puts("8052 C 42"); return 0; }\n'],
    pascal: ['pas', "program Bench(output); var n:integer; begin n:=6; if n*7=42 then writeln('8052 Pascal 42') end.\n"],
    modula2: ['mod', "MODULE Bench; FROM InOut IMPORT WriteString, WriteLn; VAR n: INTEGER; BEGIN n:=6; IF n*7=42 THEN WriteString('8052 Modula-2 42'); WriteLn END END Bench.\n"],
    basic: ['bas', '10 LET N%=6\n20 IF N%*7=42 THEN PRINT "8052 BASIC 42"\n30 END\n']
};

test('8052 engine assets and source patch match their pinned hashes', async () => {
    const directory = new URL('../overlay/scratch-gui/static/emu8052/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('provenance.json', directory), 'utf8'));
    const digest = async url => createHash('sha256').update(await readFile(url)).digest('hex');
    assert.equal(await digest(new URL('../' + manifest.patch, import.meta.url)), manifest.patchSha256);
    for (const [file, hash] of Object.entries(manifest.sha256)) {
        assert.equal(await digest(new URL(file, directory)), hash);
    }
});

test('generic 8052 exposes 32 KiB XDATA with the standard UART mode', async () => {
    const core = await createCore();
    core._emu_init_8052_console();
    core._emu_set_xdata(0x7fff, 123);
    core._emu_set_xdata(0x8000, 123);
    assert.equal(core._emu_get_xdata(0x7fff), 123);
    assert.equal(core._emu_get_xdata(0x8000), 0);
});

for (const [language, [suffix, source]] of Object.entries(programs)) {
    test(`generic 8052 boots real ACK ${language} HEX and exits over UART`, async () => {
        for (const optimize of [0, 1]) {
            const compiler = createCompiler();
            let artifact;
            try {
                const entry = `main.${suffix}`;
                ({artifact} = await compiler.compile({language, target: 'mcs51',
                    files: {[entry]: source}, entrypoints: [entry], output: 'main.ihx', optimize}));
            } finally { compiler.dispose(); }
            const bench = await createAck8052Bench(artifact);
            let output = '';
            let status = null;
            for (let slice = 0; slice < 1200 && status === null; slice++) {
                const result = bench.runSlice();
                output += new TextDecoder().decode(result.bytes);
                status = result.status;
            }
            const heading = {c: 'C', pascal: 'Pascal', modula2: 'Modula-2', basic: 'BASIC'}[language];
            assert.equal(output.trim(), `8052 ${heading} 42`);
            assert.equal(status, 0, output);
        }
    });
}

test('8052 rejects wrong machine selection and malformed firmware', () => {
    assert.equal(ackRouteFor('c', 'stc89c52rc', 'mcs51'), null);
    assert.ok(!ackInAppRoutes('c').some(route => route.platform === 'mcs51'));
    assert.throws(() => runAck8052Worker(new TextEncoder().encode(':010000000092\n:00000001FF\n')), /checksum/);
});

test('8052 separates the ACK exit status from UART text', async () => {
    const compiler = createCompiler();
    try {
        const {artifact} = await compiler.compile({language: 'c', target: 'mcs51',
            files: {'exit.c': '#include <stdio.h>\n#include <stdlib.h>\nint main(void) { puts("Exiting"); exit(7); }'},
            entrypoints: ['exit.c'], output: 'exit.ihx', optimize: 1});
        const bench = await createAck8052Bench(artifact);
        let output = '';
        for (let slice = 0; slice < 1200; slice++) {
            const result = bench.runSlice();
            output += new TextDecoder().decode(result.bytes);
            if (result.status !== null) {
                assert.equal(result.status, 7);
                assert.equal(output.trim(), 'Exiting');
                return;
            }
        }
        assert.fail('ACK did not send its exit byte.');
    } finally { compiler.dispose(); }
});
