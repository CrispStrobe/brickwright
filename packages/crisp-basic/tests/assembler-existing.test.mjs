// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {crispBasicPicoProgram} from '../pico/picobb-library.mjs';
import {compilerProfiles, compileFixture, referenceRun} from '../scripts/audit-corpus.mjs';
import {prepareSource} from '../src/source.mjs';

for (const name of ['native/linux-x64', 'native/linux-arm64', 'native/linux-armv7',
    'z80/multiply', 'z80/table', 'pico/thumb']) {
    test(`${name} keeps its two passes and needs the selected machine`, async () => {
        const filename = `examples/assembler/${name}.bas`;
        const source = await readFile(new URL('../' + filename, import.meta.url), 'utf8');
        const {lines, numberedSource} = prepareSource(source);
        assert.match(source, /FOR pass%=0 TO 2 STEP 2/);
        assert.match(source, /\[OPT pass%/);
        if (name.startsWith('z80/')) assert.deepEqual(lines.map(line => line.basicLine),
            lines.map((_, i) => 10 * (i + 1)));
        if (name === 'pico/thumb') {
            const {commands} = crispBasicPicoProgram(source);
            assert.deepEqual(commands.slice(0, lines.length), numberedSource.trimEnd().split('\n'));
            assert.equal(commands.at(-1), 'RUN');
        }
        const fixture = {id: 'file:' + filename, filename, sourcePath: filename, source};
        for (const profile of compilerProfiles) {
            const result = compileFixture(fixture, profile);
            assert.equal(result.status, 'expected-refusal');
            assert.equal(result.diagnostics[0].code, profile.numericProfile === 'native-bbcsdl'
                ? 'unsupported-assembler' : 'unsupported-memory-profile');
        }
        for (const backend of ['native', 'binary64']) {
            assert.equal((await referenceRun(fixture, backend, {})).status, 'unavailable-host-feature');
        }
    });
}
