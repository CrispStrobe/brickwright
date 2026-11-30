// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {createKim1CpmTerminal, readKim1CpmArchive} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

const [archive] = process.argv.slice(2);
assert.ok(archive, 'Pass the pinned upstream kim-1-sdshield.zip.');
const media = await readKim1CpmArchive('sdshield', new Blob([await readFile(archive)]));
const session = await createKim1CpmTerminal(media);
let transcript = '';
const unsubscribe = session.subscribe(output => { transcript = output; });

async function waitFor(pattern, action, previous = '') {
    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
        if (transcript !== previous && pattern.test(transcript)) return;
        await delay(20);
    }
    assert.fail(`${action} did not reach the expected prompt: ${JSON.stringify(transcript)}`);
}

async function command(line, result) {
    const previous = transcript;
    assert.equal(session.send(line), true, `Controller rejected ${line}`);
    assert.equal(session.send('DIR'), false, 'Controller accepted another line during guest execution');
    await waitFor(result, line, previous);
}

try {
    session.start();
    await waitFor(/CP\/M-65 for the KIM-1[\s\S]*A>\s*$/, 'Boot');
    await command('BEDIT', /Basic Text Editor[\s\S]*\r\n>$/);
    for (const line of ['10 start:', '20 lda #89', '30 ldy #2', '40 jsr start - 3', '50 rts']) {
        await command(line, /\r\n\*>$/);
    }
    await command('SAVE BWDEMO.ASM', /Saving BWDEMO\.ASM[\r\n]+>$/);
    await command('QUIT', /QUIT[\r\n]+A>$/);
    await command('ASM BWDEMO.ASM BWDEMO.COM', /Writing binary\.\.\.[\s\S]*Done\.[\r\n]+A>$/);
    await command('BWDEMO', /BWDEMO[\r\n]+YA>$/);
    await command('DIR BWDEMO.COM', /BWDEMO\s+COM[\s\S]*A>$/);
    console.log('Controller sent BEDIT, edited and saved source, assembled it, and ran BWDEMO.COM to Y.');
} finally {
    unsubscribe();
    session.dispose();
}
