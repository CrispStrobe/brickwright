// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {readLocalCodeProgram, readLocalCodeProgramBytes} from '../overlay/scratch-gui/src/lib/bw-machines/local-code-program.js';
import {
    elksBootFloppy, elksCompilerDisk, prepareElksDesmetFloppy, verifySavedElksDesmet
} from '../overlay/scratch-gui/src/lib/bw-machines/elks-desmet-c.js';
import {
    createBerkeleyLogoMachine, createBerkeleyLogo53Machine
} from '../overlay/scratch-gui/src/lib/bw-machines/berkeley-logo.js';

const program = (arrayBuffer, name = 'demo.com') => ({name, size: 2, arrayBuffer});
const bytes = () => Uint8Array.of(0x90, 0xc3);
const loadDos = file => readLocalCodeProgram(file, 'msdos86');
const media = artifact => ({size: artifact.size, arrayBuffer: () => new ArrayBuffer(artifact.size)});
const floppy = {get size () { assert.fail('invalid Logo input reached FreeDOS preparation'); }};
const abort = new Error('Switched machines while opening the file');

test('guest program rejects a non-string file name without attempting to read it', async () => {
    await assert.rejects(loadDos(program(assert.fail, 7)), /Choose a \.COM file/);
});

test('guest program reports an unreadable selection with a program-specific message', async () => {
    await assert.rejects(loadDos({name: 'demo.com', size: 2}), /Choose a readable program file/);
});

test('guest program read failure preserves its cause and identifies the failing operation', async () => {
    const cause = new Error('File disappeared');
    await assert.rejects(loadDos(program(async () => { throw cause; })), error => {
        assert.match(error.message, /Could not read the program file/);
        return error.cause === cause;
    });
});

test('guest program sends cancellation after a late file read failure', async () => {
    const controller = new AbortController();
    const read = Promise.withResolvers();
    const pending = readLocalCodeProgram(program(() => read.promise), 'msdos86', controller.signal);
    controller.abort(abort);
    read.reject(new Error('stale failure'));
    await assert.rejects(pending, error => error === abort);
});

test('guest program rejects a same-length value that did not come from an ArrayBuffer', async () => {
    await assert.rejects(loadDos(program(async () => [0x90, 0xc3])), /did not return an ArrayBuffer/);
});

test('guest program accepts an ArrayBuffer from another window', async () => {
    const foreign = runInNewContext('Uint8Array.of(0x90, 0xc3).buffer');
    assert.deepEqual(await readLocalCodeProgramBytes(program(async () => foreign), 'msdos86'), bytes());
});

test('guest program captures the selected filename across a deferred read', async () => {
    const selected = program(async () => {
        selected.name = 'other.com';
        return bytes().buffer;
    });
    const {config} = await loadDos(selected);
    assert.equal(config.title, 'demo.com');
});

test('guest program snapshots the original upload buffer before publishing a boot config', async () => {
    const original = bytes();
    const {config, fetcher} = await loadDos(program(async () => original.buffer));
    original.fill(0);
    assert.deepEqual(fetcher(config.slots.com).bytes, bytes());
});

test('guest program boots with independent bytes on each fetch', async () => {
    const {config, fetcher} = await loadDos(program(async () => bytes().buffer));
    fetcher(config.slots.com).bytes.fill(0);
    assert.deepEqual(fetcher(config.slots.com).bytes, bytes());
});

test('guest program fetch honors a cancellation from the launch owner', async () => {
    const controller = new AbortController();
    const {config, fetcher} = await readLocalCodeProgram(program(async () => bytes().buffer), 'msdos86', controller.signal);
    controller.abort(abort);
    assert.throws(() => fetcher(config.slots.com), error => error === abort);
});

test('guest program fetch honors the individual media request cancellation', async () => {
    const {config, fetcher} = await loadDos(program(async () => bytes().buffer));
    assert.throws(() => fetcher(config.slots.com, {signal: AbortSignal.abort(abort)}), error => error === abort);
});

test('CP/M loads raw Z80 instructions whose bytes happen to spell a DOS executable header', async () => {
    const header = Uint8Array.of(0x4d, 0x5a);
    const file = program(async () => header.buffer);
    const {config, fetcher} = await readLocalCodeProgram(file, 'cpm');
    assert.deepEqual(fetcher(config.slots.cpmsys).bytes, header);
    await assert.rejects(loadDos(file), /raw \.COM/);
});

test('DeSmet prepares only after both ELKS release selections are present', async () => {
    const boot = {size: elksBootFloppy.size, arrayBuffer: assert.fail};
    await assert.rejects(prepareElksDesmetFloppy([boot]), /Choose the original ELKS 0.9.2 hd32-fat.img/);
});

test('DeSmet reports a missing release pair without a destructuring error', async () => {
    await assert.rejects(prepareElksDesmetFloppy(), /Choose the original ELKS 0.9.2 fd1440-fat.img/);
});

test('DeSmet rejects a changed read length with the name of the affected ELKS image', async () => {
    const boot = {size: elksBootFloppy.size, arrayBuffer: () => new ArrayBuffer(2)};
    await assert.rejects(prepareElksDesmetFloppy([boot, media(elksCompilerDisk)]), /fd1440-fat.img file size changed/);
});

test('DeSmet reports cancellation if it happens while the release checksum is running', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis.crypto.subtle, 'digest', async () => {
        controller.abort(abort);
        return new ArrayBuffer(32);
    });
    await assert.rejects(prepareElksDesmetFloppy([media(elksBootFloppy), media(elksCompilerDisk)], controller.signal),
        error => error === abort);
});

test('DeSmet reports cancellation during a saved disk boot-sector check', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis.crypto.subtle, 'digest', async () => {
        controller.abort(abort);
        return new ArrayBuffer(32);
    });
    await assert.rejects(verifySavedElksDesmet(new Uint8Array(512), controller.signal), error => error === abort);
});

test('DeSmet does not enter the checksum after cancellation during the file read', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis.crypto.subtle, 'digest', () => assert.fail('cancelled disk reached hashing'));
    const boot = {size: elksBootFloppy.size, async arrayBuffer () {
        controller.abort(abort);
        return new ArrayBuffer(elksBootFloppy.size);
    }};
    await assert.rejects(prepareElksDesmetFloppy([boot, media(elksCompilerDisk)], controller.signal),
        error => error === abort);
});

test('Berkeley Logo 3.6 validates edited source type before inspecting guest media', async () => {
    await assert.rejects(createBerkeleyLogoMachine(floppy, undefined, null), /nonempty ASCII Logo program/);
});

test('Berkeley Logo 3.6 gives an already cancelled run precedence over a stale source error', async () => {
    await assert.rejects(createBerkeleyLogoMachine(floppy, AbortSignal.abort(abort), ''), error => error === abort);
});

test('Berkeley Logo 5.3 spots a changed archive extent before attempting a checksum', async t => {
    t.mock.method(globalThis.crypto.subtle, 'digest', () => assert.fail('changed archive reached hashing'));
    const archive = {size: 1116327, arrayBuffer: () => new ArrayBuffer(327)};
    await assert.rejects(createBerkeleyLogo53Machine(floppy, undefined, archive), /archive file size changed/);
});

test('Berkeley Logo 5.3 skips hashing a file read that completes after cancellation', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis.crypto.subtle, 'digest', () => assert.fail('cancelled archive reached hashing'));
    const archive = {size: 1116327, async arrayBuffer () {
        controller.abort(abort);
        return new ArrayBuffer(this.size);
    }};
    await assert.rejects(createBerkeleyLogo53Machine(floppy, controller.signal, archive), error => error === abort);
});

test('Berkeley Logo 5.3 reports cancellation during the publisher archive checksum', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis.crypto.subtle, 'digest', async () => {
        controller.abort(abort);
        return new ArrayBuffer(32);
    });
    const archive = {size: 1116327, arrayBuffer: () => new ArrayBuffer(1116327)};
    await assert.rejects(createBerkeleyLogo53Machine(floppy, controller.signal, archive), error => error === abort);
});
