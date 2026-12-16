// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {prepareCompiledApp} from '../src/compiled-app.mjs';
import {requireCompiledAppSDLProfile, splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';

const descriptor = {schemaVersion: 1, id: 'org.crispbasic.renderertest', name: 'Renderer test', entry: 'main.bas',
    profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64', encoding: 'latin1',
    capabilities: ['bbc.vdu', 'clock'], resources: []};
const plan = (source, extra = {}) => prepareCompiledApp({descriptor: {...descriptor, ...extra}, source, host: 'direct-c-v1'});

test('SDL admission accepts graphics, input, sound and waits but refuses unimplemented services', () => {
    const valid = plan('10 MODE 8\n20 PRINT POINT(0,0),TINT(0,0),POS,VPOS,GET(0,0),WIDTH("ABC"),TIME\n30 END\n');
    assert.equal(requireCompiledAppSDLProfile(valid), valid);
    const sound = plan('10 ENVELOPE 1,1,0,0,0,0,0,0,126,0,-1,-10,126,126\n' +
        '20 SOUND 1,1,100,10\n30 SOUND OFF\n', {capabilities: [...descriptor.capabilities, 'bbc.sound']});
    assert.equal(requireCompiledAppSDLProfile(sound), sound);
    assert.deepEqual(sound.requirements.graphics.operations, [7, 8, 9]);
    assert.throws(() => plan('10 SOUND 1,-15,100,10\n'), {code: 'missing-app-capability'});
    const mouse = plan('10 MOUSE ON 130\n20 MOUSE TO 1,2\n30 MOUSE X,Y,B\n40 MOUSE OFF\n',
        {capabilities: ['bbc.vdu', 'bbc.mouse']});
    assert.equal(requireCompiledAppSDLProfile(mouse), mouse);
    assert.deepEqual(mouse.requirements.graphics.operations, [5, 10, 11, 12]);
    assert.throws(() => plan('10 MOUSE X,Y,B\n'), {code: 'missing-app-capability'});
    const keyboard = plan('10 PRINT GET,INKEY(0),INKEY(-66),INKEY(-10),INKEY(-255)\n20 WAIT 1\n30 WAIT\n40 END\n',
        {capabilities: [...descriptor.capabilities, 'bbc.keyboard']});
    assert.equal(requireCompiledAppSDLProfile(keyboard), keyboard);
    assert.deepEqual(keyboard.requirements.graphics.operations, [3, 4, 6]);
    const line = plan('10 INPUT "Name" A$\n20 INPUT LINE "Text: " B$\n30 INPUT N%\n',
        {capabilities: [...descriptor.capabilities, 'bbc.keyboard']});
    assert.equal(requireCompiledAppSDLProfile(line), line);
    assert.equal(line.requirements.input, 'byte-stream');
    assert.throws(() => plan('10 INPUT A$\n'), {code: 'missing-app-capability'});
    const wait = plan('10 WAIT 0\n20 WAIT -2147483648\n30 WAIT 429496730\n');
    assert.equal(requireCompiledAppSDLProfile(wait), wait);
    const declaredSound = plan('10 END\n', {capabilities: [...descriptor.capabilities, 'bbc.sound']});
    assert.equal(requireCompiledAppSDLProfile(declaredSound), declaredSound);
    assert.throws(() => requireCompiledAppSDLProfile({...valid,
        requirements: {...valid.requirements, graphics: {...valid.requirements.graphics, operations: [17]}}}),
        {code: 'unsupported-app-sdl-operation'});
    assert.throws(() => requireCompiledAppSDLProfile(prepareCompiledApp({descriptor, source: '10 END\n'})),
        {code: 'unsupported-app-sdl-profile'});
});

test('renderer/readback admission refuses resources until package delivery is implemented', () => {
    const resource = {source: 'art.bin', path: 'art.bin', sha256: 'a'.repeat(64)};
    assert.throws(() => requireCompiledAppSDLProfile(plan('10 END\n', {resources: [resource]})),
        {code: 'unsupported-app-sdl-resources'});
});

test('pkg-config flags preserve spaces and metacharacters as literal argument bytes', () => {
    assert.deepEqual(splitPkgConfigFlags('-I/SDK\\ folder/include -L"/lib folder" -lSDL2 -pthread'),
        ['-I/SDK folder/include', '-L/lib folder', '-lSDL2', '-pthread']);
    assert.deepEqual(splitPkgConfigFlags("'-Dliteral=$(id)' `uname`"), ['-Dliteral=$(id)', '`uname`']);
    assert.throws(() => splitPkgConfigFlags('-I"unfinished'), /Unterminated/);
    assert.throws(() => splitPkgConfigFlags('-Iunfinished\\'), /Unterminated/);
});
