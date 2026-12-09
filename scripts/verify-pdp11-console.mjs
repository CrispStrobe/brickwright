// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Pdp11NodeWorker} from './lib/pdp11-node-worker.mjs';
import {PDP11_KIT_URL, downloadPdp11Disk, readPdp11Disk} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {createPdp11Terminal} from '../overlay/scratch-gui/src/lib/bw-machines/pdp11-terminal.js';

const kit = process.argv[2] && await readFile(process.argv[2]);
if (kit) {
    globalThis.fetch = url => {
        assert.equal(url, PDP11_KIT_URL);
        return new Response(kit);
    };
}
const original = await downloadPdp11Disk();
globalThis.Worker = Pdp11NodeWorker;

let saved;
globalThis.document = {
    baseURI: new URL('../overlay/scratch-gui/', import.meta.url).href,
    body: {appendChild() {}, removeChild() {}},
    createElement: () => ({click() {assert.equal(this.download, 'unix-v7-rl02.dsk');}})
};
globalThis.HTMLAnchorElement = class {};
HTMLAnchorElement.prototype.download = '';
globalThis.window = {
    URL: {createObjectURL(blob) {saved = blob; return 'blob:proof';}, revokeObjectURL() {}},
    setTimeout(task) {task();}
};

async function execute (session, line) {
    const complete = Promise.withResolvers();
    const prefix = '# ' + line + '\n';
    const end = setTimeout(() => complete.reject(new Error('No reply to ' + line)), 130000);
    const off = session.subscribe(text => {
        if (text.includes(prefix) && text.endsWith('\n# ')) complete.resolve(text.slice(text.lastIndexOf(prefix) + prefix.length));
    });
    try {
        if (line === 'ls') session.start();
        else assert.equal(session.send(line), true);
        return await complete.promise;
    } finally {
        clearTimeout(end);
        off();
    }
}

const session = createPdp11Terminal(original);
try {
    assert.match(await execute(session, 'ls'), /rl2unix/);
    console.log('The Controller session boots the pinned PDP-11 disk and lists files.');
    const payload = "UNIX V7 %1 'quoted'";
    const write = 'echo "' + payload + '" > /bwproof';
    assert.equal(await execute(session, write), '# ');
    assert.match(await execute(session, 'cat /bwproof'), /UNIX V7 %1 'quoted'/);
    assert.match(await execute(session, 'false'), /Exit status 1/);
    await session.exportImage();
    assert.ok(saved instanceof Blob);
    await assert.rejects(readPdp11Disk(saved), /differs from the original/);
    console.log('The guest wrote and read a file, and reported the original exit status.');
} finally {
    session.dispose();
}

const reopened = createPdp11Terminal(await readPdp11Disk(saved, undefined, {allowSaved: true}));
try {
    assert.equal(reopened.send('cat'), true);
    assert.equal(reopened.interrupt(), true);
    assert.match(await execute(reopened, 'cat /bwproof'), /UNIX V7 %1 'quoted'/);
    const invalid = new Blob([new Uint8Array(saved.size)]);
    await assert.rejects(readPdp11Disk(invalid, undefined, {allowSaved: true}), /boot sector/);
    console.log('A fresh Controller session reopened the exported RL02 and read the saved file.');
} finally {
    reopened.dispose();
}
