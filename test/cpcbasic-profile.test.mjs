// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {
    basicProfileChoices, basicProfileCompatible, codeLanguageRoutes, codeProfileMachines, standaloneBasicDrafts
} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {createCpcBasicWorkerSource} from '../overlay/scratch-gui/src/lib/code-execution-workers.js';

const root = new URL('../overlay/scratch-gui/static/cpcbasic/', import.meta.url);

test('the pinned CPCBasic files and license match their recorded SHA-256', async () => {
    const {sha256} = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
    for (const [file, hash] of Object.entries(sha256)) {
        const bytes = await readFile(new URL(file, root));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, file);
    }
});

test('CPCBasic appears in the in-app execution matrix and in other machines’ profile choices', () => {
    const findProfile = device => basicProfileChoices(device).find(profile => profile.id === 'cpcbasic');
    assert.equal(basicProfileCompatible(findProfile(null), null), true);
    assert.deepEqual(standaloneBasicDrafts({basic: 'PRINT "BBC"', cpcbasic: '10 PRINT "CPC"'}),
        {cpcbasic: '10 PRINT "CPC"'});
    const options = {remoteImages: false, remoteToolchains: false};
    assert.ok(codeLanguageRoutes('basic', null, options).some(route => route.id === 'cpcbasic' && route.available));
    for (const {id} of codeProfileMachines.filter(machine => machine.id)) {
        assert.ok(findProfile(id), id);
        assert.equal(basicProfileCompatible(findProfile(id), id), false, id);
        assert.ok(!codeLanguageRoutes('basic', id, options).some(route => route.id === 'cpcbasic'), id);
    }
});

const workerSource = () => createCpcBasicWorkerSource('https://brickwright.test/', async url => {
    assert.equal(url.origin, 'https://brickwright.test');
    assert.equal(url.pathname, '/static/cpcbasic/' + url.pathname.split('/').at(-1));
    return {ok: true, text: () => readFile(new URL(url.pathname.split('/').at(-1), root), 'utf8')};
});

async function runBasic (code, answer) {
    const source = await workerSource();
    const messages = [];
    const scope = {setTimeout, clearTimeout, console: {log () {}, warn () {}, error () {}}};
    scope.self = scope;
    await new Promise(resolve => {
        scope.postMessage = message => {
            messages.push(message);
            if (message.type === 'input') {
                queueMicrotask(() => scope.onmessage({data: {type: 'input-reply', runId: message.runId,
                    requestId: message.requestId, value: answer}}));
            }
            if (['done', 'error', 'output-limit'].includes(message.type)) resolve();
        };
        runInNewContext(source, scope);
        scope.onmessage({data: {type: 'run', runId: 1, maxOutputChars: 8192, code}});
    });
    return messages;
}

test('CPCBasic draws, pauses for INPUT, and resumes with the reply', {timeout: 3000}, async () => {
    const messages = await runBasic('10 MODE 1\n20 PLOT 100,100,2\n30 INPUT "NUMBER";n\n40 PRINT n*2\n50 END', '21');
    const index = messages.findIndex(message => message.type === 'input');
    assert.ok(index > 0);
    assert.match(messages[index].prompt, /NUMBER/);
    const frame = messages.slice(0, index).find(message => message.type === 'frame');
    assert.deepEqual([frame.width, frame.height, frame.pixels.length], [640, 400, 640 * 400 * 4]);
    const pixel = (x, y) => Array.from(frame.pixels.slice((y * 640 + x) * 4, (y * 640 + x) * 4 + 4));
    assert.notDeepEqual(pixel(100, 299), pixel(0, 299));
    assert.match(messages.slice(index + 1).filter(message => message.type === 'out').map(message => message.text).join(''), /42/);
    assert.equal(messages.at(-1).type, 'done');
});

test('CPCBasic reports a compiler error with the BASIC line', {timeout: 3000}, async () => {
    const messages = await runBasic('10 GOTO 80');
    assert.equal(messages.at(-1).type, 'error');
    assert.match(messages.at(-1).text, /80/);
});

test('CPCBasic LINE INPUT preserves spaces and commas literally', {timeout: 3000}, async () => {
    const messages = await runBasic('10 LINE INPUT "NAME";a$\n20 PRINT "["+a$+"]"', 'Ada, Grace');
    assert.equal(messages.at(-1).type, 'done');
    assert.match(messages.filter(message => message.type === 'out').map(message => message.text).join(''), /\[Ada, Grace\]/);
});
