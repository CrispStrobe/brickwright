// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {
    createKim1PascalSourceTerminal, createKim1CpmTerminal, createKim1PascalTerminal,
    kim1CpmProfiles, loadKim1CpmMedia, loadKim1PascalMedia
} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

import {createKim1PascalWorksheet} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js';

const {positionals: [bundle], values: {drive}} = parseArgs({
    options: {drive: {type: 'string', default: 'sdcard'}}, allowPositionals: true
});
const profile = kim1CpmProfiles.find(entry => entry.id === drive);
assert.ok(bundle && profile, 'Pass a pinned Media Lab Pascal ZIP and its --drive (sdcard, sdshield or k1013).');
// Retain the regular guest cycle budget while avoiding timer clamping in a headless probe.
const nativeTimeout = globalThis.setTimeout;
const nativeClearTimeout = globalThis.clearTimeout;
globalThis.setTimeout = (task, delay, ...args) =>
    delay === 0 ? setImmediate(task, ...args) : nativeTimeout(task, delay, ...args);
globalThis.clearTimeout = handle => { clearImmediate(handle); nativeClearTimeout(handle); };
const archive = new Blob([await readFile(bundle)]);
let downloads = 0;
globalThis.fetch = url => {
    assert.equal(url, profile.pascalHosted.url);
    downloads++;
    return new Response(archive);
};
const hosted = await loadKim1PascalMedia(drive);
assert.equal(downloads, 1);
globalThis.fetch = () => assert.fail('Unexpected download after choosing a local archive');
const media = await loadKim1PascalMedia(drive, archive);
assert.deepEqual(hosted.disk, media.disk);
const sample = await createKim1PascalTerminal(hosted, 'en');
let sampleOutput = '';
sample.subscribe(value => {sampleOutput = value;});
try {
    await sample.prepare(AbortSignal.timeout(420000));
    assert.match(sampleOutput, /Hello from Pascal!/);
    console.log(`${drive}: pinned download booted and ran the Machines sample`);
} finally {
    sample.dispose();
}
const baseHash = createHash('sha256').update(media.disk).digest('hex');
let saved;
// Capture the exported bytes at the browser download boundary.
globalThis.document = {
    body: {appendChild() {}, removeChild() {}},
    createElement: () => ({click() {assert.equal(this.download, `cpm65-${drive}.img`);}})
};
globalThis.HTMLAnchorElement = class {};
HTMLAnchorElement.prototype.download = '';
globalThis.window = {
    URL: {
        createObjectURL(blob) {saved = blob; return 'blob:proof';},
        revokeObjectURL() {}
    },
    setTimeout(task) {task();}
};
const program = expression => `program Edited;\nbegin\n  writeln(${expression})\nend.\n`;
for (const [expression, expected] of [['6*7', '42'], ['6*8', '48']]) {
    let session;
    let transcript = '';
    let downloaded = false;
    const worksheet = createKim1PascalWorksheet(() => {
        downloaded = true;
        return media;
    }, 'en', terminal => {
        session = terminal;
        session.subscribe(text => {transcript = text;});
        assert.throws(() => session.exportImage(), /finish successfully/);
        return () => session.dispose();
    });
    assert.equal(downloaded, false);
    try {
        const signal = AbortSignal.timeout(420000);
        await worksheet.run(program(expression), {
            signal, isCurrent: () => !signal.aborted, publishTerminal: attach => attach()
        });
        assert.equal(downloaded, true);
        assert.match(transcript, new RegExp(`\\r?\\n[ \\t]*${expected}\\r?\\n[\\r\\n]*A>\\s*$`));
        console.log('Current source printed ' + expected);
        if (expected === '48') await session.exportImage();
    } finally {
        session?.dispose();
    }
}
assert.equal(saved.size, profile.rawDiskSize ?? profile.diskSize);
if (drive !== 'sdcard') {
    const other = drive === 'k1013' ? 'sdshield' : 'k1013';
    await assert.rejects(loadKim1CpmMedia(other, null, 'en', undefined, saved), /wrong boot track/);
}
for (const [text, message, diagnostic] of [
    [program('6+ '), /could not compile DEMO.PAS/, /Syntax: ill-formed expr/],
    ['program Edited; var z: integer; begin z := 0; writeln(42 div z) end.\n', /did not run to completion/, /Div by zero at [0-9A-F]{4}/i]
]) {
    const session = await createKim1PascalSourceTerminal(media, text, 'en');
    let transcript = '';
    session.subscribe(output => {transcript = output;});
    try {
        await assert.rejects(session.prepare(AbortSignal.timeout(420000)), message);
        assert.match(transcript, diagnostic);
        assert.throws(() => session.exportImage(), /finish successfully/);
        console.log('Rejected and blocked disk export after ' + transcript.match(diagnostic)[0]);
    } finally {
        session.dispose();
    }
}
const cancelled = await createKim1PascalSourceTerminal(media, program('6*9'), 'en');
const stop = new AbortController();
const pending = cancelled.prepare(stop.signal);
stop.abort();
await assert.rejects(pending, {name: 'AbortError'});
assert.throws(() => cancelled.exportImage(), /finish successfully/);
assert.equal(cancelled.send('DIR'), false);
assert.equal(createHash('sha256').update(media.disk).digest('hex'), baseHash);
const restored = await loadKim1CpmMedia(drive, archive, 'en', undefined, saved);
const terminal = await createKim1CpmTerminal(restored, 'en');
try {
    await terminal.prepare(AbortSignal.timeout(120000));
    await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Saved program did not run')), 90000);
        terminal.subscribe(value => {
            if (/PINT DEMO\.OBB[\s\S]*\r?\n[ \t]*48\r?\n[\r\n]*A>\s*$/.test(value)) {
                clearTimeout(timer);
                resolve();
            }
        });
        assert.equal(terminal.send('PINT DEMO.OBB'), true);
    });
    console.log('Cold reopen preserved the compiled 48 program after both later failures.');
} finally {
    terminal.dispose();
}
