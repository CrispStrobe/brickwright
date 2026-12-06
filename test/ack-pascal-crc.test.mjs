// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {crispLibPascalCrcOrigins, crispLibPascalCrcSource} from '../overlay/scratch-gui/src/lib/code-example-pascal-crc.js';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const vectorsText = readFileSync(new URL('./fixtures/crisplib-pascal/crc16.tsv', import.meta.url), 'utf8');
const digest = data => createHash('sha256').update(data).digest('hex');

test('the editable program contains the pinned Pascal source ranges and upstream vectors', () => {
    const lines = crispLibPascalCrcSource.split('\n');
    for (const {path, firstLine, lastLine, sha256} of crispLibPascalCrcOrigins) {
        assert.equal(digest(lines.slice(firstLine - 1, lastLine).join('\n') + '\n'), sha256, path);
    }
    assert.equal(digest(vectorsText), 'fb71c68acce0d16afaf96be04e941a7192d90f3fa77a893f854744399242dd64');
});

async function compile (source) {
    const {createCompiler} = await loadAckCompiler();
    const compiler = createCompiler();
    try {
        const result = await compiler.compile({language: 'pascal', target: 'em44', files: {'checksum.p': source}});
        assert.equal(result.exitCode, 0);
        return result.artifact;
    } finally {
        compiler.dispose();
    }
}

async function execute (source) {
    const artifact = await compile(source);
    const {createEmRunner, emLoadImageModel} = await import(new URL('em.mjs', ackWasmBundle));
    assert.deepEqual(emLoadImageModel(artifact), {word: 4, pointer: 4});
    const runner = createEmRunner();
    try {
        const result = await runner.run({artifact});
        assert.equal(result.exitCode, 0);
        assert.equal(Buffer.from(result.stderr).toString(), '');
        return Buffer.from(result.stdout).toString();
    } finally {
        runner.dispose();
    }
}

test('a real Pascal edit changes the checksum; an invalid edit reports the authored line and permits a fresh run', async () => {
    assert.equal(await execute(crispLibPascalCrcSource), '10673\n');
    const literal = "'123456789'";
    const line = crispLibPascalCrcSource.slice(0, crispLibPascalCrcSource.indexOf(literal)).split('\n').length;
    await assert.rejects(compile(crispLibPascalCrcSource.replace(literal, '')), error => {
        assert.equal(error.code, 'COMPILE_FAILED');
        assert.ok(error.diagnostics.includes('"checksum.p", line ' + line + ':'), error.diagnostics);
        return true;
    });
    assert.equal(await execute(crispLibPascalCrcSource.replace(literal, "'123456788'")), '14736\n');
});

// Assemble a Pascal driver for the very same routine text. Both entry points process each
// vector, including a zero-length final block and streams longer than the 16-byte buffer.
test('EM44 Pascal step and block routines agree on every pinned CrispLib vector', async () => {
    const vectors = vectorsText.trimEnd().split('\n').slice(1).map(row => {
        const [name, seed, hex, expected] = row.split('\t');
        return {name, seed: parseInt(seed, 16), bytes: Buffer.from(hex, 'hex'), expected: parseInt(expected, 16)};
    });
    const cases = vectors.map(({name, seed, bytes}) => [
        '  { ' + name + ' }',
        '  stepHi := ' + (seed >> 8) + '; stepLo := ' + (seed & 255) + ';',
        '  blockHi := stepHi; blockLo := stepLo; used := 0; failed := false;',
        ...Array.from(bytes, byte => '  feed(' + byte + ');'),
        '  flush;',
        "  if failed then writeln('error')",
        "  else writeln(stepHi * 256 + stepLo:1, ' ', blockHi * 256 + blockLo:1);"
    ].join('\n'));
    const entry = crispLibPascalCrcSource.indexOf('procedure printCrc(');
    assert.ok(entry > 0);
    const program = crispLibPascalCrcSource.slice(0, entry) + `procedure checkVectors;
var stepHi, stepLo, blockHi, blockLo, status, used: integer;
    bytes: clcrcdata;
    failed: boolean;

procedure flush;
begin
  clcrcblock(blockHi, blockLo, bytes, used, status);
  if status <> 0 then failed := true;
  used := 0
end;

procedure feed(octet: integer);
begin
  clcrcstep(stepHi, stepLo, octet, status);
  if status <> 0 then failed := true;
  used := used + 1;
  bytes[used] := chr(octet);
  if used = 16 then flush
end;

begin
${cases.join('\n')}
end;
begin checkVectors end.
`;
    const expected = vectors.map(({expected: value}) => value + ' ' + value + '\n').join('');
    assert.equal(await execute(program), expected);
});
