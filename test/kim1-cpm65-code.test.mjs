// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {drives} from '../overlay/scratch-gui/src/lib/bw-machines/cpm65-media/profiles.mjs';
import {stageSourceDisk} from '../overlay/scratch-gui/src/lib/bw-machines/cpm65-media/stage-source.mjs';

const media = new URL('../overlay/scratch-gui/src/lib/bw-machines/cpm65-media/', import.meta.url);

test('the Code source-disk implementation matches the pinned Media Lab files', () => {
    const provenance = JSON.parse(readFileSync(new URL('provenance.json', media), 'utf8'));
    assert.match(provenance.revision, /^[0-9a-f]{40}$/);
    assert.deepEqual(Object.keys(provenance.files), ['profiles.mjs', 'stage-source.mjs']);
    for (const [file, hash] of Object.entries(provenance.files)) {
        assert.equal(createHash('sha256').update(readFileSync(new URL(file, media))).digest('hex'), hash, file);
    }
});

test('Pascal source staging retains the ASM filename and isolates a fresh working disk', () => {
    const {bootBytes, rawBytes, kind} = drives.find(drive => drive.kind === 'corsham');
    const fresh = new Uint8Array(rawBytes).fill(0xe5);
    const assembler = stageSourceDisk(fresh, kind, 'start: rts');
    const both = stageSourceDisk(assembler, kind, 'program Demo;\nbegin end.', 'DEMO.PAS');
    const directoryName = (disk, slot) => Buffer.from(disk.subarray(bootBytes + slot * 32 + 1,
        bootBytes + slot * 32 + 12)).toString('ascii');

    assert.equal(directoryName(assembler, 0), 'BWDEMO  ASM');
    assert.equal(directoryName(both, 0), 'BWDEMO  ASM');
    assert.equal(directoryName(both, 1), 'DEMO    PAS');
    assert.equal(assembler[bootBytes + 32], 0xe5);
    assert.equal(fresh[bootBytes], 0xe5);
    assert.throws(() => stageSourceDisk(both, kind, 'program New; begin end.', 'DEMO.PAS'), /already contains DEMO.PAS/);
    assert.throws(() => stageSourceDisk(fresh, kind, 'ü', 'DEMO.PAS'), /ASCII text/);
});

const sourceFile = path => readFileSync(new URL('../overlay/scratch-gui/src/components/' + path,
    import.meta.url), 'utf8');

test('CP/M-65 assembles current Code text and cancels outdated or stopped runs', async () => {
    const editorSource = sourceFile('tw-pseudocode/pseudocode-importer.jsx');
    const guiSource = sourceFile('gui/gui.jsx');
    const vm = {runtime: {}};
    const {prepareKim1WorksheetTerminal} = await import('../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js');
    const media = {};
    const started = [];
    const prepared = [];
    let openedCode = 0;
    let updateDuringPreparation;
    let prepareGuest;
    let stopCodeRun;
    const createKim1CpmAsmTerminal = async (input, text, locale) => {
        assert.equal(input, media);
        assert.equal(locale, 'en');
        const session = {
            text, disposed: false,
            prepare: async signal => prepareGuest?.(signal),
            dispose () { this.disposed = true; }
        };
        prepared.push(session);
        updateDuringPreparation?.();
        return session;
    };
    const marker = 'onOpenKim1Code={(loadMedia, savedSource) =>';
    const offset = guiSource.indexOf(marker);
    assert.ok(offset >= 0);
    const body = balancedFrom(guiSource, offset + marker.length, '{', '}')
        .replace("await import('../../lib/bw-machines/kim1-cpm65-asm.js')", '({createKim1CpmAsmTerminal: prepare})');
    const open = new Function('vm', 'props', 'window', 'activateCodeTab', 'kim1T', 'startStandaloneTerminal', 'prepare',
        'setStandaloneMachine', 'prepareKim1WorksheetTerminal', `return (loadMedia, savedSource) => ${body};`)(vm,
        {intl: {locale: 'en'}, onActivateTab () {}}, new EventTarget(),
        () => { openedCode++; }, (_locale, key) => key, (session, options) => {
            started.push(session);
            if (prepareGuest) {
                session.autostart = options?.autostart;
                stopCodeRun();
            }
            return () => session.dispose();
        }, createKim1CpmAsmTerminal, standalone => assert.equal(standalone, false), prepareKim1WorksheetTerminal);
    const recovered = 'start: lda #90';
    open(async signal => {
        assert.equal(signal.aborted, false);
        return media;
    }, recovered);
    assert.equal(openedCode, 1);
    const program = vm.runtime.bwLibraryCode;
    assert.equal(program.text, recovered);
    const editor = {
        props: {vm},
        state: {busy: false, libraryProgram: program, lang: 'asm', buffers: {asm: program.text},
            codeDocument: {lang: 'pseudocode'}},
        activeCode () { return this.state.buffers.asm; },
        academyOwnsDocument () { return false; },
        invalidateArcadeReport () {},
        setState (update, done) {
            Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
            done?.();
        }
    };
    const method = (signature, prefix = '') => new Function(
        `return ${prefix}function () ${scopeAfter(editorSource, signature)};`)().bind(editor);
    const run = method('runLibraryProgram = async () =>', 'async ');
    editor.cancelLibraryProgramRun = method('cancelLibraryProgramRun ()');
    stopCodeRun = method('stopCodeRun ()');
    await run();
    editor.state.buffers.asm = 'start:\\n    rts';
    await run();
    assert.deepEqual(started.map(session => session.text), [program.text, 'start:\\n    rts']);
    updateDuringPreparation = () => { editor.state.buffers.asm = 'new draft'; };
    await run();
    assert.equal(prepared.at(-1).disposed, true);
    assert.equal(started.length, 2);
    assert.equal(editor.state.busy, false);

    const loading = Promise.withResolvers();
    const disk = Promise.withResolvers();
    open(signal => {
        loading.resolve(signal);
        return disk.promise;
    });
    editor.state.libraryProgram = vm.runtime.bwLibraryCode;
    const cancelledRun = run();
    const signal = await loading.promise;
    stopCodeRun();
    assert.equal(signal.aborted, true);
    disk.resolve(media);
    await cancelledRun;
    assert.equal(prepared.length, 3);
    assert.equal(started.length, 2);
    assert.equal(editor.state.busy, false);

    open(async () => media);
    editor.state.libraryProgram = vm.runtime.bwLibraryCode;
    updateDuringPreparation = null;
    const assembling = Promise.withResolvers();
    const result = Promise.withResolvers();
    prepareGuest = signal => {
        assembling.resolve(signal);
        return result.promise;
    };
    const pending = run();
    const assemblySignal = await Promise.race([assembling.promise, pending.then(() => null)]);
    assert.ok(assemblySignal, 'Code waits for guest assembly');
    assert.equal(assemblySignal.aborted, false, 'attaching Controller does not stop its own launch');
    assert.equal(started.at(-1).autostart, false);
    assert.equal(editor.state.busy, true);
    result.reject(new Error('guest assembly failed'));
    await pending;
    assert.equal(editor.state.status, 'guest assembly failed');
    assert.equal(editor.state.busy, false);
    assert.equal(started.at(-1).disposed, false, 'Controller retains the assembler transcript');

    const edit = new Function('isDosSourceLanguage',
        `return function (text, onChange) ${scopeAfter(editorSource, 'setActiveCode (text, onChange)')};`
    )(() => false).bind(editor);
    for (const cancel of [stopCodeRun, () => edit('start: rts')]) {
        const assemblingAgain = Promise.withResolvers();
        const stoppedResult = Promise.withResolvers();
        prepareGuest = signal => {
            assemblingAgain.resolve(signal);
            return stoppedResult.promise;
        };
        const stopped = run();
        const stoppedSignal = await Promise.race([assemblingAgain.promise, stopped.then(() => null)]);
        assert.ok(stoppedSignal);
        cancel();
        assert.equal(stoppedSignal.aborted, true);
        assert.equal(started.at(-1).disposed, true);
        stoppedResult.resolve();
        await stopped;
        assert.equal(editor.state.status, '');
        assert.equal(editor.state.busy, false);
    }
});

test('the Pascal-M worksheet runs edited text and owns the whole guest operation', async () => {
    const {createKim1PascalWorksheet, KIM1_PASCAL_TARGET} = await import('../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js');
    const editorSource = sourceFile('tw-pseudocode/pseudocode-importer.jsx');
    const vm = {runtime: {}};
    const editor = {
        props: {vm},
        state: {busy: false, lang: 'pseudocode', buffers: {pseudocode: 'DEVICE pico\n'}},
        activeCode () { return this.state.buffers[this.state.lang]; },
        setState (update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); },
        cancelLibraryBuild () {},
        invalidateArcadeReport () {},
        academyOwnsDocument () { return false; }
    };
    const method = (signature, declaration = 'function ()') => new Function(
        'KIM1_PASCAL_TARGET', 'isDosSourceLanguage', `return ${declaration} ${scopeAfter(editorSource, signature)};`
    )(KIM1_PASCAL_TARGET, () => false).bind(editor);
    const run = method('runLibraryProgram = async () =>', 'async function ()');
    const stop = method('stopCodeRun ()');
    editor.cancelLibraryProgramRun = method('cancelLibraryProgramRun ()');

    let mediaRequested;
    const fetchPending = new Promise(resolve => { mediaRequested = resolve; });
    let finishDownload;
    const open = method('openLibraryCode = event =>', 'function (event)');
    const edit = method('setActiveCode (text, onChange)', 'function (text, onChange)');
    const guiSource = sourceFile('gui/gui.jsx');
    const onOpen = 'onOpenKim1PascalCode={({loadMedia, source}) =>';
    const window = {dispatchEvent: open};
    const offset = guiSource.indexOf(onOpen);
    assert.ok(offset >= 0);
    const callback = balancedFrom(guiSource, offset + onOpen.length, '{', '}');
    const openFromMachines = new Function(
        'vm', 'props', 'window', 'CODE_TAB_INDEX', 'createKim1PascalWorksheet', 'startStandaloneTerminal', 'setStandaloneMachine',
        `return ({loadMedia, source}) => ${callback};`
    )(vm, {intl: {locale: 'en'}, onActivateTab: tab => assert.equal(tab, 4)}, window, 4, createKim1PascalWorksheet,
        () => assert.fail('an obsolete transfer mounted a terminal'), standalone => assert.equal(standalone, false));
    const recovered = 'program Saved; begin writeln(42) end.';
    openFromMachines({
        source: recovered,
        loadMedia: signal => {
            mediaRequested(signal);
            return new Promise(resolve => { finishDownload = resolve; });
        }
    });
    const program = editor.state.libraryProgram;
    assert.equal(editor.state.lang, 'pascal-m');
    assert.equal(editor.state.libraryTarget, 'kim1');
    assert.equal(editor.state.buffers.pseudocode, 'DEVICE pico\n');
    assert.equal(editor.activeCode(), recovered);
    edit('program Changed; begin writeln(48) end.');
    assert.equal(finishDownload, undefined, 'opening the worksheet is lazy');

    const pending = run();
    const signal = await fetchPending;
    assert.equal(editor.state.busy, true);
    stop();
    assert.equal(signal.aborted, true);
    finishDownload(null);
    await pending;
    assert.equal(editor.state.busy, false);

    editor.state.libraryProgram = {...program, run: async (source, options) => {
        assert.equal(source, 'program Changed; begin writeln(48) end.');
        assert.ok(options.isCurrent());
        options.publishTerminal(stop); // attaching Controller stops the VM synchronously
        assert.ok(options.isCurrent());
        throw new Error('guest compilation failed');
    }};
    await run();
    assert.equal(editor.state.status, 'guest compilation failed');
    assert.equal(editor.state.busy, false);
});

test('ASM worksheet recovery selects the highest saved build and leaves the disk intact', async () => {
    const {readAsmWorkspaceDisk} = await import('../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-disk.js');
    for (const {kind, bootBytes, rawBytes} of drives) {
        const blank = new Uint8Array(rawBytes).fill(0xe5);
        assert.equal(readAsmWorkspaceDisk(blank, kind, 'en'), undefined);
        const first = stageSourceDisk(blank, kind, 'start: lda #88');
        const latest = stageSourceDisk(first, kind, 'start: lda #90\r\n    rts', 'BWDEMOA.ASM');
        const disk = stageSourceDisk(latest, kind, 'start: lda #89', 'BWDEMO2.ASM');
        const before = createHash('sha256').update(disk).digest('hex');
        assert.equal(readAsmWorkspaceDisk(disk, kind, 'en'), 'start: lda #90\n    rts');
        assert.equal(createHash('sha256').update(disk).digest('hex'), before);

        const prior = disk[bootBytes + 32];
        disk[bootBytes + 32] = 1;
        assert.equal(readAsmWorkspaceDisk(disk, kind, 'en'), 'start: lda #89');
        disk[bootBytes + 32] = prior;
        disk[bootBytes + 32 + 15] = 0;
        assert.throws(() => readAsmWorkspaceDisk(disk, kind, 'en'), /invalid directory entry or source text/);
    }
});

test('a saved Pascal worksheet recovers source and frees only the old user-zero work entries', async () => {
    const {readPascalWorkspaceDisk} = await import('../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-disk.js');
    for (const drive of drives) {
        const {kind, bootBytes, rawBytes} = drive;
        const text = `program Saved;\n{ ${'Long line '.repeat(480)} }\nend.\n`;
        const empty = new Uint8Array(rawBytes).fill(0xe5);
        assert.throws(() => readPascalWorkspaceDisk(empty, kind, 'en'), /no DEMO.PAS/);
        const source = stageSourceDisk(empty, kind, text, 'DEMO.PAS');
        const other = stageSourceDisk(source, kind, 'begin end.', 'OTHER.PAS');
        const saved = other.slice();
        const filename = (offset, name, user = 0) => {
            saved.fill(0, offset, offset + 32);
            saved[offset] = user;
            saved.set(Buffer.from(name), offset + 1);
        };
        filename(bootBytes + 64, 'DEMO    OBP');
        filename(bootBytes + 96, 'DEMO    OBB');
        filename(bootBytes + 128, 'DEMO    OBB', 1);
        const hash = data => createHash('sha256').update(data).digest('hex');
        const before = hash(saved);
        const workspace = readPascalWorkspaceDisk(saved, kind, 'en');
        assert.equal(workspace.source, text);
        assert.equal(hash(saved), before);
        for (const offset of [0, 64, 96]) assert.equal(workspace.disk[bootBytes + offset], 0xe5);
        for (const offset of [32, 128]) {
            assert.deepEqual(workspace.disk.subarray(bootBytes + offset, bootBytes + offset + 32),
                saved.subarray(bootBytes + offset, bootBytes + offset + 32));
        }
        const rerun = stageSourceDisk(workspace.disk, kind, 'program Updated; begin end.', 'DEMO.PAS');
        assert.equal(readPascalWorkspaceDisk(rerun, kind, 'en').source, 'program Updated; begin end.');
        saved[bootBytes + 15] = 0;
        assert.throws(() => readPascalWorkspaceDisk(saved, kind, 'en'), /invalid directory entry/);
        saved[bootBytes + 15] = other[bootBytes + 15];
        const offset = bootBytes + saved[bootBytes + 16] * drive.blockSize;
        saved[offset] = 0xff;
        assert.throws(() => readPascalWorkspaceDisk(saved, kind, 'en'), /invalid directory entry/);
    }
});

test('Machines opens the selected saved worksheet before loading its boot media', async () => {
    const source = sourceFile('tw-pseudocode/machine-manager.jsx');
    const body = scopeAfter(source, "const openCpmPascalCode = () => launchWithMedia('kim1-pascal-code', async signal =>");
    const controller = new AbortController();
    const savedImage = {};
    const archive = {};
    const disk = Uint8Array.of(1, 2, 3);
    const workspace = {source: 'program Saved; begin end.', disk};
    let action;
    let opened;
    const run = new Function(
        'cpmDisk', 'cpmProfile', 'cpmFile', 'locale', 'readKim1PascalWorkspace', 'loadKim1PascalMedia', 'onOpenKim1PascalCode',
        `return async signal => ${body};`
    )(savedImage, {id: 'k1013'}, archive, 'en', async (drive, file, locale, signal) => {
        assert.equal(drive, 'k1013');
        assert.equal(file, savedImage);
        assert.equal(locale, 'en');
        assert.equal(signal, controller.signal);
        return workspace;
    }, async (drive, file, locale, signal) => {
        assert.ok(action);
        assert.equal(drive, 'k1013');
        assert.equal(file, archive);
        assert.equal(signal, action.signal);
        return {disk: Uint8Array.of(4, 5, 6), pascal: true};
    }, program => {opened = program;});
    assert.equal(await run(controller.signal), true);
    assert.equal(opened.source, workspace.source);
    action = new AbortController();
    assert.deepEqual(await opened.loadMedia(action.signal), {disk, pascal: true});
    opened = null;
    controller.abort();
    await assert.rejects(run(controller.signal), {name: 'AbortError'});
    assert.equal(opened, null);
});
