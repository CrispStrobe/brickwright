// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createKim1CpmAsmTerminal} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65-asm.js';
import {readKim1CpmArchive} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

const [archiveDirectory] = process.argv.slice(2);
assert.ok(archiveDirectory, 'Pass the directory containing the three pinned upstream ZIPs.');

async function check(id, source, expected, after) {
    const file = new Blob([await readFile(join(archiveDirectory, `kim-1-${id}.zip`))]);
    const session = await createKim1CpmAsmTerminal(await readKim1CpmArchive(id, file), source, 'en');
    let shown = '';
    const unsubscribe = session.subscribe(output => { shown = output; });
    async function until(pattern) {
        const deadline = Date.now() + 180_000;
        while (Date.now() < deadline) {
            if (pattern.test(shown)) return;
            await delay(25);
        }
        assert.fail(JSON.stringify(shown));
    }

    try {
        session.start();
        assert.equal(session.send('DIR'), false, 'Manual input must wait for boot and assembly');
        await until(expected);
        await after?.(shown, session, until);
    } finally {
        unsubscribe();
        session.dispose();
    }
}

const comment = '\\' + ' Long source line from Code. '.repeat(8) + '\n';
const text = comment.repeat(20) + 'start:\n    lda #89\n    ldy #2\n    jsr start - 3\n    rts';
for (const id of ['sdcard', 'sdshield', 'k1013']) {
    await check(id, text, /BWDEMO[\r\n]+YA>$/);
    console.log(`${id}: Code source assembled in CP/M-65 and ran to Y in Controller.`);
}
await check('sdshield', 'nonsense_instruction\n', /CP\/M-65 could not assemble BWDEMO\.ASM\./, async (shown, session, until) => {
    assert.doesNotMatch(shown, /A>BWDEMO[\r\n]/);
    assert.equal(session.send('DIR'), true);
    await until(/A>DIR[\s\S]*BWDEMO +ASM[\s\S]*A>$/);
});
console.log('Invalid source stopped before execution and the Controller still accepted DIR.');
