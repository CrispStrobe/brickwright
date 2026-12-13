// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    basicEditorLanguage, basicProfileChoices, basicProfileFor, basicProfileCompatible, basicProfileName,
    codeLanguageAvailable, codeLanguageRoutes, codeProfileLanguages, codeProfileMachineOptions, codeProfileMachines, pybadgeBasicSimulatorProfile,
    pybadgeTftSimulatorProfile, CRISPBASIC_SDL_ARCADE_ROUTE
} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';
import {CODE_DOCUMENT_LANGUAGES, createCodeDocument, readCodeDocument, resolveCodeTarget} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {crispBasicAvrEndpoint, CRISPBASIC_RISCV_PROFILE} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {localToolchainEnabled} from '../overlay/scratch-gui/src/lib/sdcc-wasm/toolchain-source.js';
import {remoteToolchainsAllowed} from '../overlay/scratch-gui/src/lib/distribution-policy.js';
import {CALLIOPE_BASIC_PROFILE, CALLIOPE_BASIC_RUN_ACTION} from '../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js';
import {MICROBIT_BASIC_FIRMWARE_ACTION, MICROBIT_BASIC_RUN_ACTION, MICROBIT_TFT_RUN_ACTION, MICROBIT_TFT_WIRED_RUN_ACTION} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
import {
    collectCodeToolbarActions, runCodeActionFromFlag, selectCodeAction
} from '../overlay/scratch-gui/src/components/tw-pseudocode/code-toolbar-options.js';

test('the compiled BASIC Run and Download routes agree in both matrices', async () => {
    const {crispBasicWasmBuildAvailable, CRISPBASIC_WASM_RUNS, CRISPBASIC_WASM_EXPORTS} =
        await import('../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js');
    for (const remoteToolchains of [true, false]) {
        for (const isolatedSdl of [true, false]) {
            const environment = {remoteToolchains, isolatedSdl};
            const available = crispBasicWasmBuildAvailable(remoteToolchains);
            const routes = codeLanguageRoutes('basic', null, environment);
            for (const descriptor of [...CRISPBASIC_WASM_RUNS, ...CRISPBASIC_WASM_EXPORTS]) {
                const expected = available && (!descriptor.isolated || isolatedSdl);
                const route = routes.find(row => row.id === descriptor.id);
                assert.equal(route?.available, expected, descriptor.id);
                assert.equal(route.editorProfile, 'crispbasic-sdl');
                assert.equal(compilerMatrix.find(row => row.id === descriptor.id)?.available(environment), expected);
                assert.ok(!codeLanguageRoutes('basic', 'arduino-uno', environment)
                    .some(row => row.id === descriptor.id));
                if (descriptor.kind === 'build') assert.equal(route.runnable, false);
                else assert.equal(route.runAction, route.id);
            }
        }
    }
});

test('every editor language has a registry entry and every pair resolves unique, typed profiles', () => {
    const languageIds = codeProfileLanguages.map(({id}) => id);
    assert.equal(new Set(languageIds).size, languageIds.length);
    CODE_DOCUMENT_LANGUAGES.forEach(id => assert.ok(languageIds.includes(id), id));
    for (const {id: language} of codeProfileLanguages) {
        for (const {id: machine} of codeProfileMachines) {
            const routes = codeLanguageRoutes(language, machine);
            assert.equal(new Set(routes.map(route => route.id)).size, routes.length, `${language} × ${machine}`);
            assert.ok(routes.every(route => ['browser', 'simulator', 'hardware', 'export', 'build', 'conversion', 'guest', 'artifact']
                .includes(route.kind)), `${language} × ${machine}`);
            if (routes.length) assert.ok(codeLanguageAvailable(language, machine));
        }
    }
});

test('the CPC offers its assembly simulator with remote toolchains disabled', () => {
    const offline = {remoteToolchains: false, remoteImages: false};
    const routes = codeLanguageRoutes('asm', 'cpc6128', offline);
    assert.deepEqual(routes.map(({id, kind, available}) => [id, kind, available]), [
        ['cpc6128', 'simulator', true]
    ]);
    assert.ok(codeLanguageAvailable('basic', 'cpc6128', offline));
    assert.equal(codeLanguageAvailable('python', 'cpc6128', offline), false);
});

test('DEVICE UNO exposes the canonical Uno BASIC routes for new and existing documents', () => {
    const source = 'DEVICE UNO\nWHEN flag clicked:\n  print "Portable BASIC"';
    const fresh = createCodeDocument({lang: 'pseudocode', code: source});
    assert.equal(fresh.target, 'arduino-uno');
    assert.equal(fresh.code, source);
    const saved = readCodeDocument({...fresh, target: 'uno'});
    assert.equal(saved.target, 'uno');
    for (const target of [fresh.target, resolveCodeTarget(saved.target)]) {
        assert.ok(codeLanguageAvailable('basic', target));
        assert.deepEqual(codeLanguageRoutes('basic', target), codeLanguageRoutes('basic', 'arduino-uno'));
    }
});

test('micro:bit BASIC offers SDK source export and Python runs in its simulator', () => {
    const basicRoutes = codeLanguageRoutes('basic', 'microbit');
    assert.deepEqual(basicRoutes.map(({id, kind}) => [id, kind]),
        [['source:microbit-v2', 'export'], ['crispbasic-circuit', 'simulator'],
            [MICROBIT_BASIC_RUN_ACTION, 'simulator'], [MICROBIT_TFT_RUN_ACTION, 'simulator'],
            [MICROBIT_TFT_WIRED_RUN_ACTION, 'simulator'],
            [MICROBIT_BASIC_FIRMWARE_ACTION, 'build']]);
    const simulator = basicRoutes.find(route => route.id === MICROBIT_BASIC_RUN_ACTION);
    assert.equal(simulator.available, false, 'the Node fixture has no bundled LabWired browser runtime');
    const tft = basicRoutes.find(route => route.id === MICROBIT_TFT_RUN_ACTION);
    assert.equal(tft.available, false);
    assert.equal(tft.editorProfile, 'source:microbit-v2');
    const wired = basicRoutes.find(route => route.id === MICROBIT_TFT_WIRED_RUN_ACTION);
    assert.equal(wired.available, false);
    assert.equal(wired.editorProfile, 'source:microbit-v2');
    assert.equal(compilerMatrix.find(route => route.id === MICROBIT_TFT_RUN_ACTION).available({remoteToolchains: false}), false);
    const firmware = basicRoutes.find(route => route.id === MICROBIT_BASIC_FIRMWARE_ACTION);
    assert.equal(firmware.runnable, false);
    assert.equal(firmware.available, Boolean(process.env.BW_CRISPBASIC_MICROBIT_ENDPOINT));
    assert.equal(codeLanguageRoutes('basic', 'microbit', {remoteToolchains: false})
        .find(route => route.id === MICROBIT_BASIC_FIRMWARE_ACTION).available, false);
    assert.deepEqual(codeLanguageRoutes('python', 'microbit').map(({id, kind}) => [id, kind]),
        [['microbit-simulator', 'simulator']]);
    assert.ok(codeLanguageRoutes('asm', 'microbit').every(route => route.kind !== 'simulator'));
});

test('Calliope BASIC offers a board-specific source export and a gated simulator run', () => {
    const routes = codeLanguageRoutes('basic', 'calliopemini', {remoteToolchains: false});
    assert.deepEqual(routes.map(({id, kind}) => [id, kind]),
        [[CALLIOPE_BASIC_PROFILE, 'export'], [CALLIOPE_BASIC_RUN_ACTION, 'simulator']]);
    assert.equal(routes[0].runnable, false);
    assert.equal(routes[1].available, false);
    assert.equal(codeLanguageRoutes('basic', 'microbit').some(route => route.id === CALLIOPE_BASIC_RUN_ACTION), false);
});

test('the SDL Arcade action is stage-only and both matrices agree on isolation', () => {
    const row = compilerMatrix.find(route => route.id === CRISPBASIC_SDL_ARCADE_ROUTE.id);
    assert.equal(row?.label, CRISPBASIC_SDL_ARCADE_ROUTE.label);
    for (const isolatedSdl of [false, true]) {
        const environment = {isolatedSdl};
        const routes = codeLanguageRoutes('basic', null, environment);
        assert.equal(routes.find(route => route.id === CRISPBASIC_SDL_ARCADE_ROUTE.id)?.available, isolatedSdl);
        assert.equal(row.available(environment), isolatedSdl);
        assert.equal(routes.find(route => route.id === 'crispbasic-sdl')?.available, true);
    }
    for (const device of ['pybadge', 'microbit', 'arcade']) {
        assert.ok(!codeLanguageRoutes('basic', device, {isolatedSdl: true})
            .some(route => route.id === CRISPBASIC_SDL_ARCADE_ROUTE.id));
    }
});

test('the SDL Arcade gallery has twelve isolated Controller lessons', async () => {
    const {galleryExamplesForCode} = await import('../overlay/scratch-gui/src/lib/code-example-library.js');
    const lessons = galleryExamplesForCode.filter(example => example.runProfile === CRISPBASIC_SDL_ARCADE_ROUTE.runAction);
    assert.equal(lessons.length, 12);
    assert.equal(new Set(lessons.map(lesson => lesson.source)).size, 12);
    for (const lesson of lessons) {
        assert.equal(lesson.requires, 'isolated-sdl');
        assert.equal(lesson.profile, CRISPBASIC_SDL_ARCADE_ROUTE.editorProfile);
        assert.match(lesson.source, /^10 VDU 23,22,160;120;8,8,16,128/);
    }
});

test('PyBadge lists both simulator actions and C99 export in the matrices', () => {
    const profiles = [pybadgeBasicSimulatorProfile, pybadgeTftSimulatorProfile];
    assert.deepEqual(profiles.map(profile => profile.runAction), ['bw-basic-run-pybadge', 'bw-basic-run-pybadge-tft']);
    for (const remoteToolchains of [true, false]) {
        const options = {remoteToolchains};
        const available = remoteToolchains && Boolean(process.env.BW_CRISPBASIC_PYBADGE_ENDPOINT);
        const routes = codeLanguageRoutes('basic', 'pybadge', options);
        assert.deepEqual(routes.filter(route => route.kind === 'simulator'), profiles.map(profile => ({...profile, available})));
        for (const profile of profiles) {
            const row = compilerMatrix.find(route => route.id === profile.id);
            assert.equal(row?.label, profile.label);
            assert.equal(row?.available(options), available);
        }
        assert.deepEqual(routes.filter(route => route.kind === 'export').map(route => [route.id, route.available]),
            [['source:pybadge', true]]);
        assert.ok(!routes.some(route => route.kind === 'browser'));
        assert.equal(codeProfileMachineOptions('basic', options).some(machine => machine.id === 'pybadge'), available);
    }
    for (const device of ['pybadge-lc', 'samd51', null]) {
        const routes = codeLanguageRoutes('basic', device);
        assert.ok(!profiles.some(profile => routes.some(route => route.id === profile.id)));
    }
});

test('all hardware profiles offer the in-app BASIC interpreter only under Other machines', () => {
    for (const {id: device} of codeProfileMachines.filter(machine => machine.id)) {
        assert.ok(!codeLanguageRoutes('basic', device).some(route => route.id === 'crispbasic'), device);
        const host = basicProfileChoices(device).find(profile => profile.id === 'crispbasic');
        assert.ok(host, device);
        assert.equal(basicProfileCompatible(host, device), false, device);
        assert.equal(basicProfileCompatible(host, null), true);
    }
    assert.ok(codeLanguageRoutes('basic', null).some(route => route.id === 'crispbasic' && route.available));
});

test('BASIC C99 source profiles retain board-specific export and offer no host run', () => {
    for (const [device, target] of [['arduino-nano', 'arduino-nano'], ['arduino-mega', 'arduino-mega'],
        ['atmega168p', 'atmega168p'], ['esp8266', 'esp8266'], ['calliopemini', 'calliope-mini-v1']]) {
        const profile = basicProfileFor(device, 'crispbasic');
        assert.equal(profile?.sourceTarget, target);
        assert.equal(basicProfileCompatible(profile, device), true);
        const routes = codeLanguageRoutes('basic', device);
        assert.ok(routes.some(route => route.id === profile.id && route.kind === 'export' && route.runnable === false));
        assert.ok(!routes.some(route => route.kind === 'browser'));
    }
    for (const machine of ['attiny85', 'samd51', 'arduboy']) {
        assert.equal(basicProfileFor(machine, 'crispbasic'), undefined, machine);
        assert.equal(codeLanguageAvailable('basic', machine), false, machine);
    }
});

test('CrispBASIC EM44 runs in app and remains discoverable from a hardware project', () => {
    const id = 'crispbasic-em44';
    assert.deepEqual(codeLanguageRoutes('basic', null).find(route => route.id === id), {
        id, label: 'CrispBASIC · EM44 (Controller)', kind: 'simulator', available: true
    });
    for (const {id: machine} of codeProfileMachines.filter(profile => profile.id)) {
        assert.ok(!codeLanguageRoutes('basic', machine).some(route => route.id === id), machine);
    }
    const option = basicProfileChoices('z80').find(profile => profile.id === id);
    assert.ok(option);
    assert.equal(basicProfileCompatible(option, 'z80'), false);
    assert.equal(basicProfileCompatible(option, null), true);
});

test('RISC-V BASIC separates local C export from the policy-controlled simulator route', () => {
    for (const [options, available] of [[{}, true], [{remoteToolchains: false}, false], [{riscvHosted: false}, false]]) {
        const routes = codeLanguageRoutes('basic', 'riscv32', options);
        assert.ok(!routes.some(route => route.kind === 'browser'));
        const simulator = routes.find(route => route.id === CRISPBASIC_RISCV_PROFILE);
        assert.equal(simulator.kind, 'simulator');
        assert.equal(simulator.available, available);
        const source = routes.find(route => route.id === 'source:riscv32');
        assert.equal(source.kind, 'export');
        assert.equal(source.available, true);
        assert.equal(codeProfileMachineOptions('basic', options).some(machine => machine.id === 'riscv32'), available);
    }
    const inApp = basicProfileChoices('riscv32').find(profile => profile.id === 'crispbasic');
    assert.equal(basicProfileCompatible(inApp, 'riscv32'), false);
    assert.equal(basicProfileCompatible(inApp, null), true);
});

test('library and trainer machines also participate in the matrix', () => {
    assert.ok(codeProfileMachines.some(machine => machine.id === 'i80386'));
    assert.deepEqual(codeLanguageRoutes('sql', 'i80386').map(route => route.kind), ['guest']);
    assert.ok(codeProfileMachines.some(machine => machine.id === 'rcx'));
    assert.equal(codeLanguageRoutes('nqc', 'rcx')[0].id, 'robot-lab-rcx');
    assert.deepEqual(codeLanguageRoutes('basic', 'cardiac'), []);
    assert.equal(codeLanguageRoutes('cardiac', 'cardiac')[0].kind, 'simulator');
});

test('Pseudocode can convert to Scratch Blocks on Arduboy and the trainers keep their native routes', () => {
    assert.equal(codeLanguageAvailable('pseudocode', 'arduboy'), true);
    assert.deepEqual(codeLanguageRoutes('pseudocode', 'arduboy'), [
        {id: 'blocks', label: 'Scratch Blocks', kind: 'conversion', available: true, runnable: false}
    ]);
    for (const [machine, language, route] of [['kosmos-cp1', 'cp1', 'cp1'], ['rcx', 'nqc', 'robot-lab-rcx']]) {
        assert.equal(codeLanguageAvailable('pseudocode', machine), false, machine);
        assert.deepEqual(codeLanguageRoutes('pseudocode', machine), []);
        assert.equal(codeLanguageRoutes(language, machine)[0].id, route);
    }
});

test('profile machine choices are the executable routes, including in-app ACK', () => {
    assert.ok(codeProfileMachineOptions('pascal').some(machine => machine.id === null));
    assert.ok(codeProfileMachineOptions('pascal').some(machine => machine.id === 'z80'));
    assert.ok(!codeProfileMachineOptions('pascal').some(machine => machine.id === 'microbit'));
    assert.equal(codeLanguageRoutes('basic', 'pico', {remoteImages: false})
        .find(route => route.id === 'pico-crispbasic').available, false);
    assert.ok(codeLanguageRoutes('asm', 'riscv32', {remoteToolchains: false}).some(route => route.available));
});

test('Pascal-P5 is a Stage-only route alongside the established Pascal profiles', () => {
    const stage = codeLanguageRoutes('pascal', null);
    assert.equal(stage.find(route => route.id === 'pascal-p5')?.kind, 'browser');
    assert.ok(stage.some(route => route.id === 'ack:em44'));
    for (const {id} of codeProfileMachines.filter(machine => machine.id)) {
        assert.ok(!codeLanguageRoutes('pascal', id).some(route => route.id === 'pascal-p5'), id);
    }
    assert.ok(codeLanguageRoutes('pascal', 'eater6502').some(route => route.id === 'gpascal'));
});

test('the Green Flag consumes the selected Run route and never implicitly deploys physical hardware', () => {
    const calls = [];
    const button = (id, props) => ({props: {'data-code-action': 'run', 'data-testid': id,
        onClick: () => calls.push(id), children: id, ...props}});
    const options = collectCodeToolbarActions([
        button('first', {}), button('selected', {}), button('disabled', {disabled: true}),
        button('empty-ack', {disabled: true, 'data-code-action-selectable-while-disabled': true}),
        button('usb', {'data-code-explicit-run': true})
    ]).run;
    assert.equal(selectCodeAction(options, 'empty-ack').selectableWhileDisabled, true);
    assert.equal(selectCodeAction(options, 'disabled').selectableWhileDisabled, false);
    const event = {preventDefault: () => calls.push('consumed')};
    assert.equal(runCodeActionFromFlag(selectCodeAction(options, 'selected'), event), true);
    assert.equal(runCodeActionFromFlag(selectCodeAction(options, 'disabled'), event), true);
    assert.equal(runCodeActionFromFlag(selectCodeAction(options, 'empty-ack'), event), true);
    assert.equal(runCodeActionFromFlag(selectCodeAction(options, 'usb'), event), true);
    assert.equal(runCodeActionFromFlag(selectCodeAction(options, 'selected'), event, {busy: true}), true);
    assert.equal(runCodeActionFromFlag(undefined, event), false);
    assert.deepEqual(calls, ['consumed', 'selected', 'consumed', 'consumed', 'consumed', 'consumed']);
});

test('only Forth gains a Z80 CP/M route and it respects remote image policy', () => {
    assert.equal(codeLanguageRoutes('forth', 'z80')[0].id, 'forth-cpm');
    assert.ok(codeProfileMachineOptions('forth').some(device => device.id === 'z80'));
    assert.ok(!codeProfileMachineOptions('forth', {remoteImages: false}).some(device => device.id === 'z80'));
    assert.deepEqual(codeLanguageRoutes('fe', 'z80'), []);
    assert.deepEqual(codeLanguageRoutes('tcl', 'z80'), []);
    assert.equal(codeLanguageRoutes('forth', 'i8086')[0].id, 'dos');
    assert.equal(codeLanguageRoutes('forth', 'riscv32')[0].id, 'riscv32');
});

test('the BAS tab offers ACK on V7 and Stage, and BBC BASIC Z80 belongs to the Z80 bench', () => {
    assert.equal(basicEditorLanguage('pdp11-v7'), 'ack-basic');
    assert.equal(basicEditorLanguage(null, 'ack-basic'), 'ack-basic');
    const bbc = basicProfileChoices(null).find(profile => profile.id === 'bbc');
    assert.equal(basicProfileCompatible(bbc, null), false);
    assert.equal(basicProfileCompatible(bbc, 'z80'), true);
    assert.ok(codeLanguageRoutes('basic', null).some(route => route.id.startsWith('ack:')));
    assert.ok(codeLanguageRoutes('basic', 'pdp11-v7').some(route => route.id === 'ack:pdpv7'));
});

test('STM32 has no Cowgol execution profile', () => {
    for (const target of ['stm32f030', 'stm32f103', 'stm32g030']) {
        assert.equal(codeLanguageAvailable('cowgol', target), false, target);
        assert.deepEqual(codeLanguageRoutes('cowgol', target), []);
    }
});

test('80386 BASIC has a guest profile and unavailable micro:bit and AVR runs advertise source', () => {
    const mikeos = basicProfileFor('i80386');
    assert.equal(mikeos.id, 'mikeos-basic');
    assert.equal(mikeos.guestLibrary, mikeos.id);
    assert.ok(basicProfileChoices('i80386').includes(mikeos));
    const guest = remoteImages => codeLanguageRoutes('basic', 'i80386', {remoteImages})
        .find(route => route.id === 'mikeos-basic');
    assert.equal(guest(true).kind, 'guest');
    assert.ok(guest(true).available);
    assert.equal(guest(false).available, false);
    assert.match(basicProfileName('source:microbit-v2', {device: 'microbit', remoteToolchains: false}), /C99 source/);
    assert.match(basicProfileName('bbc-c99', {device: 'arduino-uno', remoteToolchains: false}), /C99 source/);
});

test('compiled board BASIC offers Run only when the matching firmware route is ready', () => {
    const boards = [
        ['arduino-uno', 'bbc-c99', 'C99', true],
        ['atmega328p', 'bbc-c99', 'C99', true],
        ['pico', 'bbc-c99', 'C99', false],
        ['stc89c52rc', 'bbc-c89', 'C89', false]
    ];
    const avrCompiler = compilerMatrix.find(route => route.label === 'CrispBASIC → C99' &&
        route.device === 'arduino-uno' && route.execution === 'Run AVR firmware');
    assert.ok(avrCompiler);
    for (const remoteToolchains of [true, false]) {
        const avrReady = remoteToolchains && remoteToolchainsAllowed() && Boolean(crispBasicAvrEndpoint);
        assert.equal(avrCompiler.available({remoteToolchains}), avrReady);
        for (const [device, profile, dialect, avr] of boards) {
            const route = codeLanguageRoutes('basic', device, {remoteToolchains}).find(row => row.id === profile);
            assert.ok(basicProfileChoices(device).some(row => row.id === profile), device);
            assert.ok(route?.available, device);
            const canRun = (avr && avrReady) ||
                (device === 'stc89c52rc' && remoteToolchains && localToolchainEnabled());
            if (canRun) {
                assert.equal(route.kind, 'simulator', device);
                assert.equal(route.editorProfile, profile, device);
                assert.equal(route.runAction, 'bw-basic-compiled-run', device);
                assert.equal(route.label, `BBC BASIC (compiled ${dialect})`, device);
            } else {
                assert.equal(route.kind, 'export', device);
                assert.equal(route.runnable, false, device);
                assert.equal(route.runAction, undefined, device);
                assert.equal(route.label, `BBC BASIC (${dialect} source)`, device);
            }
        }
    }
});

test('AVR boards agree on the board-specific BASIC Run route in both matrices', async () => {
    const {AVR_BASIC_RUN_ACTION} = await import('../overlay/scratch-gui/src/lib/bw-debug/avr-basic-firmware.js');
    for (const board of ['arduino-nano', 'arduino-mega', 'atmega168p']) {
        const compiler = compilerMatrix.find(route => route.id === AVR_BASIC_RUN_ACTION && route.device === board);
        assert.ok(compiler);
        for (const remoteToolchains of [true, false]) {
            const options = {remoteToolchains};
            const available = remoteToolchains && Boolean(process.env.BW_CRISPBASIC_AVR_BOARD_ENDPOINT);
            const routes = codeLanguageRoutes('basic', board, options);
            assert.equal(routes.find(route => route.id === AVR_BASIC_RUN_ACTION).available, available);
            assert.equal(compiler.available(options), available);
            assert.ok(routes.some(route => route.id === `source:${board}` && route.kind === 'export' && route.available));
        }
    }
});

test('NodeMCU BASIC exposes the configured open-runtime route and retains its own C99 export', async () => {
    const {ESP8266_BASIC_PROFILE, ESP8266_BASIC_RUN_ACTION} = await import(
        '../overlay/scratch-gui/src/lib/bw-debug/esp8266-basic-firmware.js');
    assert.equal(basicProfileFor('esp8266', 'crispbasic').id, ESP8266_BASIC_PROFILE);
    const compiler = compilerMatrix.find(route => route.id === ESP8266_BASIC_RUN_ACTION);
    assert.ok(compiler);
    for (const remoteToolchains of [true, false]) {
        const options = {remoteToolchains};
        const available = remoteToolchains && Boolean(process.env.BW_CRISPBASIC_ESP8266_ENDPOINT);
        const routes = codeLanguageRoutes('basic', 'esp8266', options);
        assert.equal(routes.find(route => route.id === ESP8266_BASIC_RUN_ACTION).available, available);
        assert.equal(compiler.available(options), available);
        assert.ok(routes.some(route => route.id === ESP8266_BASIC_PROFILE && route.kind === 'export'));
        assert.ok(!routes.some(route => route.kind === 'browser'));
    }
});

test('each configured BASIC board route identifies its editor profile and at least twelve lessons', async () => {
    const {examplesForCode, matchesCodeExampleScope} = await import('../overlay/scratch-gui/src/lib/code-example-library.js');
    const boards = {
        kim1: ['source:kim1', 'bw-basic-run-kim1'],
        'arduino-nano': ['source:arduino-nano', 'bw-basic-avr-board-run'],
        'arduino-mega': ['source:arduino-mega', 'bw-basic-avr-board-run'],
        atmega168p: ['source:atmega168p', 'bw-basic-avr-board-run'],
        esp8266: ['source:esp8266', 'bw-basic-esp8266-run'],
        microbit: ['source:microbit-v2', 'bw-basic-run-microbit'],
        calliopemini: ['source:calliope-mini-v1', 'bw-basic-run-calliope'],
        pybadge: ['source:pybadge', 'bw-basic-run-pybadge']
    };
    for (const [machine, [editorProfile, runAction]] of Object.entries(boards)) {
        const routes = codeLanguageRoutes('basic', machine, {remoteToolchains: false});
        const route = routes.find(row => row.kind === 'simulator' && row.editorProfile);
        assert.equal(route?.editorProfile, editorProfile, machine);
        assert.equal(route.runAction, runAction, machine);
        assert.equal(route.available, false);
        const examples = examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine, language: 'basic', basicProfile: route.editorProfile
        }));
        assert.ok(new Set(examples.map(example => example.title.en)).size >= 12, machine);
        if (machine === 'microbit') assert.ok(examples.some(example => example.id === 'basic-microbit-v2-matrix-scan'));
        if (machine === 'pybadge') assert.ok(examples.some(example => example.id === 'basic-pybadge-tft-line-rectangle' &&
            example.runProfile === 'bw-basic-run-pybadge-tft'));
    }
});
