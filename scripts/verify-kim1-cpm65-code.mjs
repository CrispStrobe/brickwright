// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {prepareKim1WorksheetTerminal} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js';
import {createKim1CpmAsmTerminal} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65-asm.js';
import {createKim1CpmTerminal, kim1CpmProfiles, loadKim1CpmMedia, readKim1AsmWorkspace} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

const [archiveDirectory, ...requested] = process.argv.slice(2);
const driveIds = kim1CpmProfiles.map(profile => profile.id);
assert.ok(archiveDirectory && requested.every(id => driveIds.includes(id)),
    `Usage: node scripts/verify-kim1-cpm65-code.mjs --hosted|archive-directory [${driveIds.join(' | ')}] …`);
const hosted = archiveDirectory === '--hosted';
const selected = requested.length ? [...new Set(requested)] : driveIds;

async function loadMedia (id, savedImage) {
    const file = hosted ? undefined : new Blob([await readFile(join(archiveDirectory, `kim-1-${id}.zip`))]);
    return loadKim1CpmMedia(id, file, 'en', AbortSignal.timeout(60_000), savedImage);
}

function startAsm (session) {
    const signal = AbortSignal.timeout(180_000);
    return prepareKim1WorksheetTerminal(session, terminal => () => terminal.dispose(),
        {signal, isCurrent: () => !signal.aborted});
}

async function withTerminal (sessionPromise, exercise, start = terminal => terminal.start()) {
    const session = await sessionPromise;
    let shown = '';
    const unsubscribe = session.subscribe(output => { shown = output; });
    const output = () => shown;
    async function until (pattern, read = output) {
        const deadline = performance.now() + 180_000;
        while (performance.now() < deadline) {
            if (pattern.test(read())) return;
            await delay(12);
        }
        assert.fail(`${session.title} did not reach ${pattern}.\n${shown.slice(-1800)}`);
    }
    const command = async (line, expected) => {
        // The transcript can end with a temporary diagnostic after the prompt.
        // Match the new response from that prompt even after the diagnostic clears.
        const start = shown.lastIndexOf('A>') + 2;
        assert.equal(session.send(line), true, `The session did not accept ${line}.`);
        await until(expected, () => shown.slice(start));
    };

    try {
        const started = start(session);
        assert.equal(session.send('DIR'), false, 'Manual input must wait for boot and assembly');
        await started;
        return await exercise({session, until, command, output});
    } finally {
        unsubscribe();
        session.dispose();
    }
}

async function exportDisk (session, id) {
    const previousWindow = globalThis.window;
    const previousDocument = globalThis.document;
    const previousAnchor = globalThis.HTMLAnchorElement;
    let image;
    let downloaded = false;
    const link = {click () {
        assert.equal(this.download, `cpm65-${id}.img`);
        assert.equal(this.href, 'blob:cpm65');
        assert.equal(this.type, 'application/octet-stream');
        assert.ok(image instanceof Blob);
        downloaded = true;
    }};
    class DownloadLink {}
    DownloadLink.prototype.download = '';
    globalThis.HTMLAnchorElement = DownloadLink;
    globalThis.document = {createElement: tag => {
        assert.equal(tag, 'a');
        return link;
    }, body: {appendChild () {}, removeChild () {}}};
    globalThis.window = {
        URL: {
            createObjectURL (blob) {
                image = blob;
                return 'blob:cpm65';
            },
            revokeObjectURL () {}
        },
        setTimeout: callback => callback()
    };
    try {
        await session.exportImage();
        assert.ok(downloaded, 'The terminal did not export a disk.');
        return image;
    } finally {
        globalThis.window = previousWindow;
        globalThis.document = previousDocument;
        globalThis.HTMLAnchorElement = previousAnchor;
    }
}

async function verifyPersistence (id) {
    const media = await loadMedia(id);
    const image = await withTerminal(createKim1CpmTerminal(media), async ({session, until, command}) => {
        await until(/CP\/M-65 for the KIM-1[\s\S]*A>\s*$/);
        await command('DIR ASM.COM', /ASM +COM[\s\S]*A>\s*$/);
        await command('DIR BEDIT.COM', /BEDIT +COM[\s\S]*A>\s*$/);
        await command('REN NOTES.ASM=HELLO.ASM', /\r?\nA>\s*$/);
        await command('TYPE NOTES.ASM', /Hello, world![\s\S]*A>\s*$/i);
        return exportDisk(session, id);
    });
    assert.equal(image.size, media.profile.rawDiskSize ?? media.profile.diskSize);

    const savedMedia = await loadMedia(id, image);
    await withTerminal(createKim1CpmTerminal(savedMedia), async ({until, command}) => {
        await until(/CP\/M-65 for the KIM-1[\s\S]*A>\s*$/);
        await command('DIR NOTES.ASM', /NOTES +ASM[\s\S]*A>\s*$/);
        await command('TYPE NOTES.ASM', /Hello, world![\s\S]*A>\s*$/i);
    });
}

const comment = '\\' + ' Long source line from Code. '.repeat(8) + '\n';
const text = comment.repeat(20) + 'start:\n    lda #89\n    ldy #2\n    jsr start - 3\n    rts';
for (const id of selected) {
    const media = await loadMedia(id);
    const asmImage = await withTerminal(createKim1CpmAsmTerminal(media, text, 'en'), async ({session, until}) => {
        await until(/BWDEMO[\r\n]+YA>\s*$/);
        return hosted ? exportDisk(session, id) : null;
    }, startAsm);
    console.log(`PASS ${id} assembler: edited Code source assembled in CP/M-65 and printed Y.`);
    if (hosted) {
        const recovered = await readKim1AsmWorkspace(id, asmImage, 'en');
        assert.equal(recovered, text);
        const saved = await loadMedia(id, asmImage);
        const edited = recovered.replace('#89', '#90');
        const rebuiltImage = await withTerminal(createKim1CpmAsmTerminal(saved, edited, 'en'), async ({session, until, command}) => {
            await until(/BWDEMO1[\r\n]+ZA>\s*$/);
            await command('DIR BWDEMO.ASM', /BWDEMO +ASM[\s\S]*A>\s*$/);
            await command('BWDEMO', /BWDEMO[\r\n]+YA>\s*$/);
            return exportDisk(session, id);
        }, startAsm);
        assert.equal(await readKim1AsmWorkspace(id, rebuiltImage, 'en'), edited);
        console.log(`PASS ${id} saved ASM: the edit printed Z, and the original source and executable remained usable.`);
        await verifyPersistence(id);
        console.log(`PASS ${id} disk: the shell recovered its renamed file from the exported disk.`);
    }
}

if (selected.includes('sdshield')) {
    const media = await loadMedia('sdshield');
    await withTerminal(createKim1CpmAsmTerminal(media, 'start:\n  nope #$42\n  rts\n', 'en'),
        async ({output, until, command}) => {
            await until(/CP\/M-65 could not assemble BWDEMO\.ASM\./);
            assert.doesNotMatch(output(), /A>BWDEMO[\r\n]/);
            await command('DIR', /BWDEMO +ASM[\s\S]*A>\s*$/);
        }, session => assert.rejects(startAsm(session), /CP\/M-65 could not assemble BWDEMO\.ASM/));
    console.log('Code received the assembler error and the Controller terminal still accepted DIR.');
}
