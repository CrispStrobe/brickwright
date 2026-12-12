// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {codeExampleBasicProfile, codeExampleLanguages, codeExampleMachines, codeExampleSurfaces,
    examplesForCode, groupCodeExamples, matchesCodeExampleScope, matchesCodeExampleSearch, resolveCodeExampleTarget} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const title = example => typeof example.title === 'string' ? example.title : example.title.en;

test('every catalog machine and language scope has one row per title and keeps its variants', () => {
    const machines = ['', 'stage', ...new Set(examplesForCode.flatMap(codeExampleMachines))];
    const languages = ['', ...new Set(examplesForCode.flatMap(codeExampleLanguages))];
    const tags = ['', ...new Set(examplesForCode.flatMap(codeExampleSurfaces))];
    const results = new Set();
    for (const machine of machines) {
        for (const language of languages) {
            for (const tag of tags) {
                const matches = examplesForCode.filter(example => matchesCodeExampleScope(example, {
                    machine, language, tags: tag ? [tag] : []
                }));
                const groups = groupCodeExamples(matches, title);
                assert.equal(new Set(groups.map(group => group.key)).size, groups.length);
                assert.equal(groups.flatMap(group => group.variants).length, matches.length);
                for (const example of groups.flatMap(group => group.variants)) {
                    if (language) assert.ok(codeExampleLanguages(example).includes(language));
                    if (machine && machine !== 'stage') assert.ok(codeExampleMachines(example).includes(machine));
                    if (machine === 'stage') assert.deepEqual(codeExampleMachines(example), []);
                    if (tag) assert.ok(codeExampleSurfaces(example).includes(tag));
                    results.add(example.id);
                }
            }
        }
    }
    assert.equal(results.size, new Set(examplesForCode.map(example => example.id)).size);
    const greetings = groupCodeExamples(examplesForCode, title).filter(group => group.title === 'A first message');
    assert.equal(greetings.length, 1);
    assert.ok(greetings[0].variants.some(example => example.id === 'c-i8086-greeting'));
    assert.ok(greetings[0].variants.some(example => example.id === 'c-riscv32-greeting'));
    assert.ok(greetings[0].variants.some(example => example.id === 'c-greeting'));
});

test('Pico BASIC profiles keep separate source variants without duplicating the lesson', () => {
    const profiles = ['pico-bbcbasic', 'pico-stefan', 'pico-piccolo', 'pico-crispbasic'];
    for (const basicProfile of profiles) {
        const matches = examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine: 'pico', language: 'basic', basicProfile
        }));
        const greeting = groupCodeExamples(matches, title).find(group => group.title === 'A first message');
        assert.equal(greeting.variants.length, 1, basicProfile);
        assert.equal(codeExampleBasicProfile(greeting.variants[0]), basicProfile);
    }
});

test('all twelve Scratch-stage C examples compile through packaged ACK and execute in CP/M', async t => {
    const expected = {
        greeting: ['Hello, Brickwright!'],
        'rectangle-area': ['42'],
        'count-up': ['1', '2', '3', '4', '5'],
        'count-down': ['5', '4', '3', '2', '1', 'Go!'],
        'choose-message': ['Level complete'],
        sum: ['15'],
        squares: ['1', '4', '9', '16', '25'],
        coordinates: ['11', '12', '13', '21', '22', '23'],
        'powers-of-two': ['1', '2', '4', '8', '16', '32'],
        swap: ['25', '14'],
        'minutes-and-seconds': ['12', '34'],
        'cube-function': ['64']
    };
    const examples = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine: 'stage', language: 'c'}) &&
        example.runProfile === 'bw-ack-in-app-cpm-run');
    assert.equal(examples.length, Object.keys(expected).length);
    const route = ackRouteFor('c', 'z80', 'cpm');
    for (const example of examples) {
        await t.test(example.id, async () => {
            assert.equal(example.runProfile, 'bw-ack-in-app-cpm-run');
            const bytes = await compileAck(example.source, route, {
                loadCompiler: loadAckCompiler, fetcher: () => assert.fail('expected packaged ACK')
            });
            const result = await runCpmProgram({bytes, maxSteps: 8_000_000});
            assert.equal(result.terminated, true);
            assert.equal(result.exitCode, 0);
            const start = result.screen.trim().split(/\r?\n/).map(line => line.trim());
            const list = expected[example.id.replace(/^c-(?:ack-in-app-cpm-)?/, '')];
            assert.deepEqual(start.filter(line => list.includes(line)), list);
        });
    }
});

test('the Python tabs share board examples only when they use the same interpreter', () => {
    for (const machine of ['microbit', 'calliopemini']) {
        const ids = language => examplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language}))
            .map(example => example.id);
        assert.equal(ids('python').length, 12, machine);
        assert.deepEqual(ids('python'), ids('micropython'));
    }
    const selected = examplesForCode.find(example => example.id === 'microbit-starter-heart');
    assert.equal(matchesCodeExampleScope(selected, {machine: 'stage', language: 'python'}), false);
    assert.equal(matchesCodeExampleScope(selected, {machine: 'pico', language: 'python'}), false);
});

test('Z80 C has twelve examples for the packaged ACK CP/M profile', () => {
    const examples = examplesForCode.filter(example => matchesCodeExampleScope(example, {
        machine: 'z80', language: 'c', runProfile: 'bw-ack-run'
    }));
    assert.equal(examples.length, 12);
    for (const example of examples) {
        assert.equal(example.runProfile, 'bw-ack-run');
        const stage = examplesForCode.find(candidate => candidate.runProfile === 'bw-ack-in-app-cpm-run' &&
            candidate.language === 'c' && title(candidate) === title(example));
        assert.equal(example.source, stage?.source);
    }
});

test('Arduboy offers twelve sketches for its simulator and no BASIC profile', async () => {
    const {basicProfileChoices, basicProfileCompatible, codeLanguageAvailable, codeLanguageRoutes} =
        await import('../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js');
    assert.equal(codeLanguageAvailable('basic', 'arduboy'), false);
    assert.deepEqual(codeLanguageRoutes('basic', 'arduboy'), []);
    const browser = basicProfileChoices(null).find(profile => profile.id === 'crispbasic');
    assert.equal(basicProfileCompatible(browser, 'arduboy'), false);
    assert.ok(codeLanguageRoutes('c', 'arduboy').some(route => route.id === 'arduino' && route.available));
    const sketches = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine: 'arduboy', language: 'c'}));
    assert.equal(sketches.length, 12);
    assert.ok(sketches.every(example => example.runProfile === 'bw-run-arduino-sketch'));
});

test('Spectrum does not inherit host CrispBASIC or the Z80 BBC BASIC catalog', async () => {
    const {basicProfileFor, basicProfileCompatible, codeLanguageRoutes} =
        await import('../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js');
    const {crispBasicSpectrumProfile} = await import('../overlay/scratch-gui/src/lib/crispbasic-compiler.js');
    const browser = basicProfileFor(null, 'crispbasic');
    for (const machine of ['zx48', 'zx128']) {
        // BASIC on a Spectrum is its own compiled ROM route, never the host
        // interpreter or the Z80 bench's BBC BASIC.
        assert.equal(basicProfileFor(machine, browser.id).id, crispBasicSpectrumProfile(machine));
        assert.equal(basicProfileCompatible(browser, machine), false);
        const routes = codeLanguageRoutes('basic', machine).map(route => route.id);
        assert.ok(routes.includes(crispBasicSpectrumProfile(machine)), machine);
        assert.ok(!routes.some(id => id === 'crispbasic' || id === 'bbc'), machine);
        assert.deepEqual(examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine, language: 'basic', basicProfile: browser.id
        })), []);
    }
    // The in-app interpreter is a stage profile; boards reach it under
    // Other machines (#2220), so its lessons are scoped to the stage only.
    for (const machine of ['stage', 'pico', 'arduino-uno']) {
        const matches = examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine, language: 'basic', basicProfile: browser.id
        }));
        const countdown = groupCodeExamples(matches, title).find(group => group.title === 'A countdown');
        assert.equal(countdown?.variants.length, machine === 'stage' ? 1 : undefined, machine);
    }
    assert.equal(basicProfileFor('z80').id, 'bbc');
});

test('CrispBASIC EM22 and EM44 profiles keep separate in-app examples', () => {
    for (const target of ['em22', 'em44']) {
        const basicProfile = `crispbasic-${target}`;
        const examples = machine => examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine, language: 'basic', basicProfile
        }));
        const stage = examples('stage');
        assert.ok(stage.some(example => example.id === `basic-crispbasic-${target}-array-total`));
        assert.ok(stage.every(example => codeExampleBasicProfile(example) === basicProfile));
        for (const machine of ['zx48', 'zx128', 'pico', 'z80']) assert.deepEqual(examples(machine), []);
    }
});

test('the C gallery scopes Z80 and RISC-V sources to their selected compiler', () => {
    const scoped = (machine, options) => examplesForCode.filter(example => matchesCodeExampleScope(example, {
        machine, language: 'c', ...options
    }));
    for (const profile of ['bw-ack-z80bench-run', 'bw-run-c-z80']) {
        assert.ok(scoped('z80', {runProfile: profile}).some(example => example.runProfile === profile));
        assert.ok(scoped('z80', {runProfile: profile}).every(example => !example.runProfile ||
            example.runProfile === profile));
    }
    for (const [compiler, ids] of [['browser', ['rvc-hello', 'rvc-fib']], ['server', ['rvc-floats']]]) {
        const starters = scoped('riscv32', {riscvCompiler: compiler}).filter(example => example.riscvCompiler);
        assert.equal(starters.length, 12);
        assert.ok(ids.every(id => starters.some(example => example.id === id)), compiler);
        assert.equal(new Set(starters.map(example => example.id)).size, 12);
    }
    for (const machine of ['arduino-uno', 'arduino-nano', 'atmega328p', 'arduino-mega']) {
        const starters = scoped(machine, {runProfile: 'bw-run-arduino-sketch'});
        assert.ok(starters.some(example => example.id === 'ino-hello'));
    }
    assert.ok(!scoped('attiny85', {}).some(example => example.id === 'ino-hello'));
});

test('both Spectrum targets have their own C lessons and exclude the stage BASIC countdown', () => {
    const matches = (machine, language, runProfile) => examplesForCode.filter(example =>
        matchesCodeExampleScope(example, {machine, language, runProfile}));
    for (const machine of ['zx48', 'zx128']) {
        const c = matches(machine, 'c', 'bw-run-c-spectrum');
        assert.equal(c.length, 12, machine);
        assert.ok(c.every(example => example.id.startsWith('c-spectrum-')), machine);
        assert.ok(c.some(example => example.id === 'c-spectrum-border'), machine);
        assert.equal(matches(machine, 'basic').some(example => title(example) === 'A countdown'), false, machine);
    }
    assert.ok(matches('stage', 'basic').some(example => title(example) === 'A countdown'));
});

test('machine scopes honor normalized ids, verified benches and explicit retarget refusals', () => {
    const variant = {language: 'pseudocode', authored: 'Arduino_Uno', devices: ['PICO', 'Arduino_Nano', 'attiny85'],
        files: {program: 'code.bw', circuit: 'uno.json'}, benches: {pico: 'pico.json', attiny85: 'tiny.json'},
        transformRefused: {'ATTINY85': 'No matching output pin'}};
    assert.deepEqual(codeExampleMachines(variant), ['pico', 'arduino-uno']);
    assert.ok(matchesCodeExampleScope(variant, {machine: ' ARDUINO_UNO '}));
    assert.ok(!matchesCodeExampleScope(variant, {machine: 'arduino-nano'}));
    assert.ok(!matchesCodeExampleScope(variant, {machine: 'ATTINY85'}));
});

test('board-only catalog programs do not advertise retargets without a matching bench', () => {
    const catalog = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/examples/index.json', import.meta.url), 'utf8'));
    for (const [id, authored] of [['mb05-lesson', 'microbit'], ['spike01-obstacle-avoid', 'spike']]) {
        const recipe = catalog.find(entry => entry.id === id);
        assert.ok(recipe);
        assert.deepEqual(codeExampleMachines(recipe), [authored]);
        assert.equal(matchesCodeExampleScope(recipe, {machine: 'atmega168p', language: 'pseudocode'}), false);
        assert.equal(resolveCodeExampleTarget(recipe, 'attiny85'), null);
    }
    const portable = {authored: 'microbit', devices: ['microbit', 'calliopemini', 'arduino-uno'],
        files: {program: 'demo.bw'}, benches: {'arduino-uno': 'uno.json'}};
    assert.deepEqual(codeExampleMachines(portable), ['microbit', 'calliopemini', 'arduino-uno']);
});

test('an explicit machine choice cannot silently select another target, while unscoped loads prefer the authored machine', () => {
    const example = {authored: 'PICO', devices: ['Arduino_Uno', 'PICO']};
    assert.equal(resolveCodeExampleTarget(example, ' Arduino_Uno ', 'pico'), 'arduino-uno');
    assert.equal(resolveCodeExampleTarget(example, 'stage', 'pico'), null);
    assert.equal(resolveCodeExampleTarget(example, 'attiny85', 'pico'), null);
    assert.equal(resolveCodeExampleTarget(example, null, null), 'pico');
    assert.equal(resolveCodeExampleTarget(example, null, 'arduino-uno'), 'arduino-uno');
});

test('standalone Controller lessons are available in app without claiming Scratch graphics or a hardware machine', () => {
    const example = {deviceOnly: true, files: {program: 'terminal.bw', controller: 'controller.json'}};
    assert.ok(matchesCodeExampleScope(example, {machine: 'stage', language: 'pseudocode', tags: ['simulator']}));
    assert.ok(!matchesCodeExampleScope(example, {machine: 'stage', tags: ['stage']}));
    assert.ok(!matchesCodeExampleScope(example, {machine: 'pico'}));
});

test('a passive catalog drawing is discoverable under Circuit without being listed as executable Pseudocode', () => {
    const example = {kind: 'circuit', files: {program: 'notes.bw', circuit: 'board.json'}};
    assert.ok(matchesCodeExampleScope(example, {tags: ['circuit']}));
    assert.ok(!matchesCodeExampleScope(example, {language: 'pseudocode'}));
    assert.ok(!matchesCodeExampleScope(example, {machine: 'stage'}));
});

test('catalog grouping drops repeated copies while retaining different execution variants', () => {
    const variants = groupCodeExamples([
        {id: 'same', title: 'Print a value'}, {id: 'same', title: 'Print a value'},
        {id: 'other', title: 'Print a value', runProfile: 'cpm'}
    ], title);
    assert.equal(variants.length, 1);
    assert.deepEqual(variants[0].variants.map(example => example.id), ['same', 'other']);
});

test('catalog search accepts words across translated titles, machine ids, and toolchain labels', () => {
    const fields = ['Fläche eines Rechtecks', 'Arduino_Uno', 'CrispBASIC (in app)', 'avr:basic'];
    assert.equal(matchesCodeExampleSearch('flache UNO avr-basic', fields), true);
    assert.equal(matchesCodeExampleSearch('rechtecks esp8266', fields), false);
    assert.equal(matchesCodeExampleSearch('false', [false, null]), false);
});

test('stage aliases belong to in-app examples and never appear as physical destinations', () => {
    const example = {id: 'stage-run', language: 'python', machines: ['scratch-stage'], source: 'print(42)'};
    assert.deepEqual(codeExampleMachines(example), []);
    assert.equal(matchesCodeExampleScope(example, {machine: 'in-app', language: 'python', tags: ['stage']}), true);
    assert.equal(matchesCodeExampleScope(example, {machine: 'arduino-uno', language: 'python'}), false);
    assert.equal(resolveCodeExampleTarget(example, 'scratch-stage', 'arduino-uno'), null);
    assert.equal(matchesCodeExampleScope({...example, kind: 'stage', machines: ['arduino-uno']},
        {machine: 'stage', language: 'python'}), false);
});

test('one example with malformed optional metadata cannot take down filtering for valid routes', () => {
    const example = {id: 'older', language: 'c', machines: {}, devices: ['pico', null, 23], surfaces: false};
    assert.deepEqual(codeExampleMachines(example), ['pico']);
    assert.equal(matchesCodeExampleScope(example, {machine: 'pico', language: 'c'}), true);
});

test('distinct run profiles and physical destinations survive a reused catalogue ID', () => {
    const a = {id: 'same', title: 'Print', language: 'c', machine: 'z80', runProfile: 'cpm', routes: ['ack:cpm', 'wasm']};
    const b = {...a, runProfile: 'rom'};
    const c = {...a, machine: 'pico'};
    const d = {...a, routes: ['wasm', 'ack:cpm']};
    assert.deepEqual(groupCodeExamples([a, b, c, d], title)[0].variants, [a, b, c]);
});

test('a metadata-only Python item does not promise a source conversion to a different editor', () => {
    const example = {id: 'file-ref', language: 'python', machine: 'microbit', files: {program: 'file.py'}};
    assert.equal(matchesCodeExampleScope(example, {machine: 'microbit', language: 'python'}), true);
    assert.equal(matchesCodeExampleScope(example, {machine: 'microbit', language: 'micropython'}), false);
});

test('declared Scratch and physical variants share a lesson without switching an in-app editor to hardware', () => {
    const example = {id: 'portable', machines: ['scratch-stage', 'pico'], language: 'python', source: 'print(42)'};
    assert.deepEqual(codeExampleMachines(example), ['pico']);
    assert.ok(matchesCodeExampleScope(example, {machine: 'stage', language: 'python'}));
    assert.ok(matchesCodeExampleScope(example, {machine: 'pico', language: 'python'}));
    assert.equal(resolveCodeExampleTarget(example, null, null), null);
    assert.equal(resolveCodeExampleTarget(example, null, 'pico'), 'pico');
    assert.equal(resolveCodeExampleTarget(example, 'stage', 'pico'), null);
});

test('Targets includes lessons for either selected surface while keeping the machine scope', () => {
    const stage = {language: 'pseudocode', machine: 'stage', source: 'WHEN flag clicked:'};
    const circuit = {language: 'pseudocode', machine: 'pico', files: {program: 'demo.bw', circuit: 'bench.json'}};
    assert.ok(matchesCodeExampleScope(stage, {tags: ['stage', 'circuit']}));
    assert.ok(matchesCodeExampleScope(circuit, {tags: ['stage', 'circuit']}));
    assert.ok(!matchesCodeExampleScope(circuit, {tags: ['stage', 'robots']}));
    assert.ok(!matchesCodeExampleScope(circuit, {machine: 'stage', tags: ['stage', 'circuit']}));
});

test('alternate source buffers and Controller layouts stay distinct even if the catalogue reuses an ID', () => {
    const first = {id: 'demo', title: 'Print', language: 'python', machine: 'pico', source: 'print(1)'};
    const second = {...first, source: 'print(2)'};
    const third = {...first, files: {controller: 'first.json'}};
    const fourth = {...first, files: {controller: 'second.json'}};
    const [group] = groupCodeExamples([first, second, third, fourth, {...second}, {...third}], title);
    assert.deepEqual(group.variants, [first, second, third, fourth]);
});
