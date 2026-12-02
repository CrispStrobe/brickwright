// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {createKim1CpmTerminal, loadKim1CpmMedia} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

const [archive, ...extra] = process.argv.slice(2);
assert.ok(archive && !extra.length, 'Pass the pinned upstream kim-1-sdshield.zip or --hosted.');
const file = archive === '--hosted' ? null : new Blob([await readFile(archive)]);
const media = await loadKim1CpmMedia('sdshield', file, 'en', AbortSignal.timeout(60000));
const session = await createKim1CpmTerminal(media);
let transcript = '';
const unsubscribe = session.subscribe(output => { transcript = output; });

async function waitFor(pattern, action, previous = '', timeoutMs = 90000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        if (transcript !== previous && pattern.test(transcript)) return;
        await delay(20);
    }
    assert.fail(`${action} did not reach the expected prompt: ${JSON.stringify(transcript)}`);
}

async function command(line, result, timeoutMs) {
    const previous = transcript;
    assert.equal(session.send(line), true, `Controller rejected ${line}`);
    assert.equal(session.send('DIR'), false, 'Controller accepted another line during guest execution');
    await waitFor(result, line, previous, timeoutMs);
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
    await command('ASM BWDEMO.ASM BWDEMO.COM', /Writing binary\.\.\.[\s\S]*Done\.[\r\n]+A>$/, 180000);
    await command('BWDEMO', /BWDEMO[\r\n]+YA>$/);
    await command('DIR BWDEMO.COM', /BWDEMO\s+COM[\s\S]*A>$/);
    console.log('Controller sent BEDIT, edited and saved source, assembled it, and ran BWDEMO.COM to Y.');
} finally {
    unsubscribe();
    session.dispose();
}
