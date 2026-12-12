// SPDX-License-Identifier: BSD-3-Clause
// Explicit integration test. The reference interpreter and its CP/M runner
// come from BBCZ80_COM and BW_BOARD, as in assembler-existing-z80.test.mjs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {checkZ80Assembly} from './support/z80-oracle.mjs';

const board = file => pathToFileURL(resolve(process.env.BW_BOARD, 'src', file));
const [com, {BbcZ80Runner}] = await Promise.all([
    readFile(process.env.BBCZ80_COM), import(board('bbc-z80-runner.js'))
]);

function reference(source) {
    const runner = new BbcZ80Runner({com}).start(source, {maxSteps: 8_000_000});
    const {reason, output} = runner.runToCompletion();
    assert.equal(reason, 'ok');
    return {output, read: address => runner.mem[address]};
}

function portable(source) {
    const machine = createAssemblyInterpreter(source, {assembler: 'z80'});
    for (const event of machine.events) assert.equal(event.kind, 'basic');
    const {text, memory} = machine.snapshot();
    return {output: text, read: address => memory[address]};
}

test('BBCBASIC.COM assembles all 696 canonical Z80 encodings', () => checkZ80Assembly(reference));
test('portable BASIC assembles all 696 canonical Z80 encodings', () => checkZ80Assembly(portable));
