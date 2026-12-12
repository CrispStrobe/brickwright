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
import examples from '../overlay/scratch-gui/src/lib/code-example-stage.js';

const root = new URL('../overlay/scratch-gui/static/cpcbasic/', import.meta.url);

test('the pinned CPCBasic files and license match their recorded SHA-256', async () => {
    const {sha256} = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
    for (const [file, hash] of Object.entries(sha256)) {
        const bytes = await readFile(new URL(file, root));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, file);
    }
});

test('CPCBasic belongs to the Amstrad CPC 6128 and is an other-machine choice everywhere else', () => {
    const findProfile = device => basicProfileChoices(device).find(profile => profile.id === 'cpcbasic');
    assert.equal(findProfile(null).device, 'cpc6128');
    assert.equal(basicProfileCompatible(findProfile(null), null), false);
    assert.deepEqual(standaloneBasicDrafts({basic: 'PRINT "BBC"', cpcbasic: '10 PRINT "CPC"'}),
        {cpcbasic: '10 PRINT "CPC"'});
    const options = {remoteImages: false, remoteToolchains: false};
    assert.ok(!codeLanguageRoutes('basic', null, options).some(route => route.id === 'cpcbasic'));
    assert.ok(codeLanguageRoutes('basic', 'cpc6128', options).some(route => route.id === 'cpcbasic' && route.available));
    for (const {id} of codeProfileMachines.filter(machine => machine.id)) {
        assert.ok(findProfile(id), id);
        assert.equal(basicProfileCompatible(findProfile(id), id), id === 'cpc6128', id);
        assert.equal(codeLanguageRoutes('basic', id, options).some(route => route.id === 'cpcbasic'), id === 'cpc6128', id);
    }
});

const workerSource = () => createCpcBasicWorkerSource('https://brickwright.test/', async url => {
    assert.equal(url.origin, 'https://brickwright.test');
    assert.equal(url.pathname, '/static/cpcbasic/' + url.pathname.split('/').at(-1));
    return {ok: true, text: () => readFile(new URL(url.pathname.split('/').at(-1), root), 'utf8')};
});

async function runBasic (code, answers = [], onMessage) {
    const source = await workerSource();
    const messages = [];
    let nextAnswer = 0;
    const scope = {setTimeout, clearTimeout, console: {log () {}, warn () {}, error () {}}};
    scope.self = scope;
    await new Promise(resolve => {
        scope.postMessage = message => {
            messages.push(message);
            onMessage?.(message, data => scope.onmessage({data}));
            if (message.type === 'input') {
                queueMicrotask(() => scope.onmessage({data: {type: 'input-reply', runId: message.runId,
                    requestId: message.requestId, value: answers[nextAnswer++]}}));
            }
            if (['done', 'error', 'output-limit'].includes(message.type)) resolve();
        };
        runInNewContext(source, scope);
        scope.onmessage({data: {type: 'run', runId: 1, maxOutputChars: 8192, code}});
    });
    return messages;
}

test('CPCBasic draws, pauses for INPUT, and resumes with the reply', {timeout: 3000}, async () => {
    const messages = await runBasic('10 MODE 1\n20 PLOT 100,100,2\n30 INPUT "NUMBER";n\n40 PRINT n*2\n50 END', ['21']);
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

test('CPCBasic INKEY$ receives characters from the current host run', {timeout: 3000}, async () => {
    let sent = false;
    const messages = await runBasic('10 PRINT "READY"\n20 FRAME\n30 a$=INKEY$\n40 IF a$="" THEN 20\n50 PRINT "KEY=";a$', [],
        (message, post) => {
            if (sent || message.type !== 'out' || !message.text.includes('READY')) return;
            sent = true;
            post({type: 'key', runId: message.runId + 1, key: 'X'});
            post({type: 'key', runId: message.runId, key: 'K'});
        });
    assert.equal(messages.at(-1).type, 'done');
    assert.match(messages.filter(message => message.type === 'out').map(message => message.text).join(''), /KEY=K/);
});

test('CPCBasic reports a compiler error with the BASIC line', {timeout: 3000}, async () => {
    const messages = await runBasic('10 GOTO 80');
    assert.equal(messages.at(-1).type, 'error');
    assert.match(messages.at(-1).text, /80/);
});

test('CPCBasic LINE INPUT preserves spaces and commas literally', {timeout: 3000}, async () => {
    const messages = await runBasic('10 LINE INPUT "NAME";a$\n20 PRINT "["+a$+"]"', ['Ada, Grace']);
    assert.equal(messages.at(-1).type, 'done');
    assert.match(messages.filter(message => message.type === 'out').map(message => message.text).join(''), /\[Ada, Grace\]/);
});

const catalogCases = {
    'draw-a-box': {plot: [100, 299]},
    'hello-colour': {output: /HELLO, CPC!/},
    'times-table': {output: /7 x\s*10\s*=\s*70/},
    'running-average': {answers: ['11', '15', '19'], output: /Mean:\s*15/},
    'personal-greeting': {answers: ['Ada, Grace'], output: /\* Ada, Grace \*/},
    'sort-temperatures': {output: /7\s+12\s+18\s+23/},
    checksum: {output: /Total:\s*40/},
    'string-reverse': {output: /KCIRB/},
    'coordinate-grid': {plot: [320, 199]},
    'radial-pattern': {plot: [320, 199]},
    'bar-chart': {plot: [120, 299]},
    'walk-frames': {output: /FINISH/, animation: true},
    'pick-colour': {answers: ['3'], output: /Pen:\s*3/, plot: [170, 299]}
};

test('the CPCBasic catalog contains exactly the qualified examples', () => {
    const ids = examples.filter(example => example.profile === 'cpcbasic').map(example => example.id);
    assert.deepEqual(ids.sort(), Object.keys(catalogCases).map(id => 'basic-cpcbasic-' + id).sort());
});

for (const [id, expected] of Object.entries(catalogCases)) {
    test(`CPCBasic example ${id} executes`, {timeout: 7000}, async () => {
        const example = examples.find(item => item.id === 'basic-cpcbasic-' + id);
        assert.equal(example.machine, 'cpc6128');
        const messages = await runBasic(example.source, expected.answers);
        assert.equal(messages.at(-1).type, 'done', messages.at(-1).text);
        if (expected.output) {
            assert.match(messages.filter(message => message.type === 'out').map(message => message.text).join(''), expected.output);
        }
        const frames = messages.filter(message => message.type === 'frame');
        if (expected.plot) {
            const frame = frames.at(-1);
            const [x, y] = expected.plot;
            const offset = (y * frame.width + x) * 4;
            assert.notDeepEqual(frame.pixels.slice(offset, offset + 4), frame.pixels.slice(0, 4));
        }
        if (expected.animation) {
            const frameDigest = frame => createHash('sha256').update(frame.pixels).digest('hex');
            assert.ok(new Set(frames.map(frameDigest)).size > 2);
        }
    });
}
