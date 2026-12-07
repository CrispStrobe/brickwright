// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadKim1PascalMedia, readKim1PascalWorkspace} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';
import {createKim1PascalWorksheet} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js';

const [drive, bundle] = process.argv.slice(2);
assert.ok(drive && bundle, 'Pass the drive (sdcard, sdshield or k1013) and matching Pascal ZIP.');
const archive = new Blob([await readFile(bundle)]);
globalThis.fetch = () => assert.fail('Unexpected download after choosing a local archive');
const media = await loadKim1PascalMedia(drive, archive);

// Use the normal cycle budget without browser timer clamping in this CLI.
const nativeTimeout = globalThis.setTimeout;
const nativeClearTimeout = globalThis.clearTimeout;
globalThis.setTimeout = (task, delay, ...args) =>
    delay === 0 ? setImmediate(task, ...args) : nativeTimeout(task, delay, ...args);
globalThis.clearTimeout = handle => { clearImmediate(handle); nativeClearTimeout(handle); };
let saved;
globalThis.document = {
    body: {appendChild() {}, removeChild() {}},
    createElement: () => ({click() {assert.equal(this.download, `cpm65-${drive}.img`);}})
};
globalThis.HTMLAnchorElement = class {};
HTMLAnchorElement.prototype.download = '';
globalThis.window = {
    URL: {createObjectURL(blob) {saved = blob; return 'blob:proof';}, revokeObjectURL() {}},
    setTimeout(task) {task();}
};

async function run (configuration, recoveredSource, edit, expected, command, response) {
    let terminal;
    let transcript = '';
    const worksheet = createKim1PascalWorksheet(() => configuration, 'en', session => {
        terminal = session;
        session.subscribe(value => {transcript = value;});
        return () => session.dispose();
    }, recoveredSource);
    const signal = AbortSignal.timeout(420000);
    try {
        await worksheet.run(edit(worksheet.text), {signal, isCurrent: () => !signal.aborted, publishTerminal: attach => attach()});
        assert.match(transcript, new RegExp(`\\r?\\n[ \\t]*${expected}\\r?\\n[\\r\\n]*A>\\s*$`));
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`The guest did not answer "${command}"`)), 90000);
            terminal.subscribe(value => {
                if (response.test(value)) {
                    clearTimeout(timer);
                    resolve();
                }
            });
            if (!terminal.send(command)) {
                clearTimeout(timer);
                reject(new Error(`The guest refused "${command}"`));
            }
        });
        await terminal.exportImage();
    } finally {
        terminal?.dispose();
    }
}

await run(media, undefined, text => text.replace('6*7', '6*8'), 48,
    'REN NOTES.PAS=HELLO.PAS', /REN NOTES[.]PAS=HELLO[.]PAS[\s\S]*A>\s*$/);
const firstImage = saved;
const originalSource = 'program Demo;\nbegin\n  writeln(6*8)\nend.\n';
const workspace = await readKim1PascalWorkspace(drive, firstImage);
assert.equal(workspace.source, originalSource);
await run({...media, disk: workspace.disk}, workspace.source, text => text.replace('6*8', '6*9'), 54,
    'DIR NOTES.PAS', /DIR NOTES[.]PAS[\s\S]*NOTES +PAS[\s\S]*A>\s*$/);
assert.equal((await readKim1PascalWorkspace(drive, saved)).source, originalSource.replace('6*8', '6*9'));
assert.equal((await readKim1PascalWorkspace(drive, firstImage)).source, originalSource);
console.log(`${drive}: recovered 48, edited and ran 54, kept NOTES.PAS, and preserved the original image`);
