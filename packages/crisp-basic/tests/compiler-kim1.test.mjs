// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import test from 'node:test';
import {compactPlatform} from '../src/compiler/compact-platforms.mjs';
import {validateCompactArtifact} from '../src/compiler-compact-targets.mjs';

const source = [
    '10 FOR I%=1 TO 5', '20 S%=S%+I%', '30 NEXT', '40 PRINT "TOTAL ";S%', '50 END'
].join('\n') + '\n';
const ref = process.env.CRISPBASIC_KIM1_BOARD;
const required = process.env.CRISPBASIC_REQUIRE_COMPACT_CROSS === '1';
const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));

test('expanded KIM-1 embeds the maintained ROM adapter and admits only contiguous user RAM', async () => {
    const adapter = await readFile(new URL('../compiler-platforms/retro/kim1.c', import.meta.url), 'utf8');
    assert.equal(compactPlatform('kim1'), adapter);
    const image = (...lines) => Buffer.from([...lines, ':00000001FF'].join('\n'));
    const info = validateCompactArtifact('kim1', image(':01200000EAf5'));
    assert.equal(info.executionAddress, 0x2000);
    assert.equal(info.stackBytes, 1024);
    assert.throws(() => validateCompactArtifact('kim1', image(':01200000EAF4')), /checksum/);
    assert.throws(() => validateCompactArtifact('kim1', image(':013C0000EAD9')), /outside target memory/);
    assert.throws(() => validateCompactArtifact('kim1', image(':01200100EAF4')), /contiguous/);
    assert.throws(() => validateCompactArtifact('kim1', image(':01200000EAF5', ':0400000500002001D6')), /only Intel HEX data and EOF/);
});

test('compiled KIM-1 BASIC and checked division errors run through the NMOS CPU and monitor TTY', {
    skip: !required && !ref && 'set CRISPBASIC_KIM1_BOARD to the pinned bw-board checkout', timeout: 120000
}, async t => {
    assert.ok(ref, 'CRISPBASIC_KIM1_BOARD must name the pinned bw-board checkout');
    const {createKim1Machine, controlKim1Machine, stepKim1Machine} =
        await import(pathToFileURL(path.resolve(ref, 'src/kim1-machine.js')));
    const work = await mkdtemp(path.join(tmpdir(), 'crispbasic-kim1-test-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    const prepare = async (name, text) => {
        const input = path.join(work, name + '.bas'), image = path.join(work, name + '.hex');
        await writeFile(input, text);
        const built = spawnSync(process.execPath, [cli, 'compile', input, '--target', 'kim1', '--json', '-o', image],
            {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const receipt = JSON.parse(built.stdout);
        assert.equal(receipt.target, 'kim1');
        assert.equal(receipt.artifacts[0].loadAddress, 0x2000);
        assert.ok(receipt.artifacts[0].imageBytes <= 0x1c00);
        assert.equal(receipt.commands[0].args[receipt.commands[0].args.indexOf('--cpu') + 1], '6502');
        return await readFile(image, 'ascii');
    };
    const pumpUntil = (machine, pattern, start = 0) => {
        const deadline = machine.cpu.cycles + 8_000_000;
        let chunk = '';
        while (machine.running && !machine.error && machine.cpu.cycles < deadline) {
            stepKim1Machine(machine);
            if (machine.ttyOutput.length !== start + chunk.length) {
                chunk = machine.ttyOutput.slice(start);
                if (pattern.test(chunk)) break;
            }
        }
        assert.equal(machine.error, null);
        assert.match(chunk, pattern);
        return chunk;
    };
    const machine = createKim1Machine();
    controlKim1Machine(machine, 'useBrickwrightRom');
    controlKim1Machine(machine, 'setTty', {enabled: true, baud: 300});
    pumpUntil(machine, /KIM>$/);
    const launch = () => {
        const start = machine.ttyOutput.length;
        controlKim1Machine(machine, 'sendTty', '2000 G');
        return pumpUntil(machine, /\r\nKIM>$/, start);
    };

    const image = await prepare('total', source);
    assert.throws(() => controlKim1Machine(machine, 'loadProgram', image.replace(/^(.{9})../, (_, header) => header + '00')), /checksum/i);
    assert.equal(controlKim1Machine(machine, 'loadProgram', image), true);
    assert.equal(launch(), '2000 \r\n2000 D8GTOTAL 15\r\n\r\nKIM>');
    assert.equal(launch(), '2000 \r\n2000 D8GTOTAL 15\r\n\r\nKIM>');

    const error = '10 A%=0\n20 PRINT "BEFORE"\n30 PRINT ;7 DIV A%\n40 PRINT "UNREACHABLE"\n';
    assert.equal(controlKim1Machine(machine, 'loadProgram', await prepare('bad-divisor', error)), true);
    const line = launch();
    assert.match(line, /BEFORE\r\nBASIC line 3: division by zero\r\n\r\nKIM>$/);
    assert.doesNotMatch(line, /UNREACHABLE/);
});
