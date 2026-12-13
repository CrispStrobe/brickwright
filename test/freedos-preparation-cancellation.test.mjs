// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import artifacts from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json' with {type: 'json'};
import {guestWebMedia} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {readFreedosGuestPackage} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';
import {readCwsdpmi, readDjgppCoprocessor} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-djgpp.js';
import {loadCuteMouse} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-mouse.js';

const machineLib = '../overlay/scratch-gui/src/lib/bw-machines/';
const cancelledRead = (artifact, abort, reason) => ({
    size: artifact.size,
    async arrayBuffer () {
        abort.abort(reason);
        throw new Error('The previous dialog closed during read');
    }
});
const emptyFat12 = size => {
    const bytes = new Uint8Array(size);
    const bpb = new DataView(bytes.buffer);
    // Enough filesystem structure for the guest launcher to stage its startup
    // files before it reads the HDD package. Nothing here can boot.
    bytes.set([0xeb, 0x3c, 0x90]);
    bpb.setUint16(11, 512, true);
    bytes[13] = 2;
    bpb.setUint16(14, 1, true);
    bytes[16] = 2;
    bpb.setUint16(17, 112, true);
    bpb.setUint16(19, size / 512, true);
    bytes[21] = 0xf0;
    bpb.setUint16(22, 4, true);
    bytes.set([0x55, 0xaa], 510);
    for (const sector of [1, 5]) bytes.set([0xf0, 0xff, 0xff], sector * 512);
    return new Blob([bytes]);
};
const cases = [
    ['amb-dos', 'createAmbMachine', 'amb', 'freedos720'],
    ['dojs-dos', 'createDojsMachine', 'dojs', 'freedos14', ['djgpp205']],
    ['gifsicle-dos', 'createGifsicleMachine', 'gifsicle', 'freedos14', ['cwsdpmi']],
    ['grafx2-dos', 'createGrafx2Machine', 'grafx2', 'freedos14', ['cwsdpmi', 'djgpp205', 'cutemouse']],
    ['imgedit-dos', 'createImgEditMachine', 'imgedit', 'freedos14'],
    ['ldebug-dos', 'createLdebugMachine', 'ldebug', 'freedos14'],
    ['microweb-dos', 'createMicroWebMachine', 'microweb', 'freedos14'],
    ['sopwith', 'createSopwithMachine', 'sopwith', 'freedos14'],
    ['sqlite-dos', 'createSqliteMachine', 'sqlite', 'freedos14', ['cwsdpmi', 'djgpp205']],
    ['sudoku86', 'createSudoku86Machine', 'sudoku86', 'freedos14'],
    ['tinyasm-dos', 'createTinyasmMachine', 'tinyasm', 'freedos720'],
    ['tpasm-dos', 'createTpasmMachine', 'tpasm', 'freedos14', ['djgpp205']],
    ['wde-dos', 'createWdeMachine', 'wde', 'freedos14'],
    ['zmiy', 'createZmiyMachine', 'zmiy', 'freedos720']
];

for (const [module, factory, program, boot, dependencies = []] of cases) {
    test(`${program} retains cancellation from its selected archive read`, async t => {
        const floppy = guestWebMedia[boot];
        const hash = Buffer.from(floppy.sha256, 'hex');
        // Admit the inert boot fixture at the digest edge. The production ZIP
        // read and launch code still run up to the exact cancellation point.
        t.mock.method(globalThis.crypto.subtle, 'digest', (_algorithm, bytes) => {
            assert.equal(bytes.byteLength, floppy.size);
            return Promise.resolve(hash.buffer.slice(hash.byteOffset, hash.byteOffset + hash.byteLength));
        });
        const { [factory]: create } = await import(machineLib + module + '.js');
        const abort = new AbortController();
        const reason = new Error(`Cancelled ${program} launch`);
        const archive = cancelledRead(artifacts[program], abort, reason);
        const extras = dependencies.map(id => ({size: artifacts[id].size,
            arrayBuffer: () => assert.fail(`Do not open ${id} after cancellation`)}));
        await assert.rejects(create(emptyFat12(floppy.size), abort.signal, archive, ...extras),
            error => error === reason);
    });
}

for (const [name, read, id] of [
    ['CWSDPMI', readCwsdpmi, 'cwsdpmi'], ['DJGPP', readDjgppCoprocessor, 'djgpp205'],
    ['CuteMouse', loadCuteMouse, 'cutemouse']
]) {
    test(`${name} forwards the launch signal into its file read`, async () => {
        const abort = new AbortController();
        const reason = new Error(`Cancelled ${name} read`);
        await assert.rejects(read(cancelledRead(artifacts[id], abort, reason), abort.signal), error => error === reason);
    });
}

const fixture = {name: 'program', size: 2, sha256: 'a'.repeat(64), files: ['RUN.COM']};

test('a guest ZIP refuses non-binary data even when it could be coerced to the expected length', async t => {
    t.mock.method(globalThis.crypto.subtle, 'digest', assert.fail);
    await assert.rejects(readFreedosGuestPackage({
        size: 2, arrayBuffer: async () => [0, 0]
    }, fixture), /did not return an ArrayBuffer/);
});

test('a cancelled hashing operation reports the launch reason over a late hashing rejection', async t => {
    const abort = new AbortController();
    const reason = new Error('Cancelled during digest');
    t.mock.method(globalThis.crypto.subtle, 'digest', async () => {
        abort.abort(reason);
        throw new Error('digest transport closed');
    });
    await assert.rejects(readFreedosGuestPackage(new Blob(['AB']), fixture, abort.signal), error => error === reason);
});

test('guest extraction uses the owned archive bytes that passed verification', async t => {
    const zip = new JSZip();
    zip.file('RUN.COM', Uint8Array.of(0xc9));
    const supplied = await zip.generateAsync({type: 'uint8array'});
    const expected = createHash('sha256').update(supplied).digest('hex');
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    t.mock.method(globalThis.crypto.subtle, 'digest', (algorithm, bytes) => {
        supplied.fill(0);
        return digest(algorithm, bytes);
    });
    const output = await readFreedosGuestPackage({size: supplied.length, arrayBuffer: async () => supplied.buffer},
        {...fixture, size: supplied.length, sha256: expected});
    assert.deepEqual(output, [{name: 'RUN.COM', bytes: Uint8Array.of(0xc9)}]);
});
