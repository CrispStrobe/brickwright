// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = [
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'syncCodeRunRoute () {',
    'async saveCodeFile () {',
    'saveBlob (bytes, name, mime, options) {',
    'async _compileNqc () {',
    'async compileNqcToFile () {',
    'async sendNqcToBrick () {',
    'async writeFirmwareWhenAvailable (build, write) {',
    'async exportI8086 (kind) {',
    '_programName () {'
].map(signature => codeEditorMethod(importer, signature)).join('\n').replace(
    /import\(\s*\/\*[\s\S]*?\*\/\s*'\.\.\/\.\.\/lib\/bw-asm\/pseudocode-8086.js'\)/g,
    'Promise.resolve({buildPseudocode8086})'
);

function fixture ({lang = 'nqc', machine = 'rcx', runtime = {}, downloadBlob = () => assert.fail('Unexpected download')} = {}) {
    const Editor = codeDocumentEditorClass(importer, methods, {
        downloadBlob, CODE_FILES: {c: {mime: 'text/x-c'}, pseudocode: {mime: 'text/plain'}},
        buildPseudocode8086: async () => ({bytes: Uint8Array.of(0xcd, 0x20)})
    });
    const editor = new Editor();
    editor.props = {vm: {runtime}, projectTitle: 'DOS test'};
    editor.state = {lang, libraryTarget: machine, buffers: {
        nqc: 'task main() {}', c: 'int main(void) {}', pseudocode: 'DEVICE I8086\n'
    }};
    editor.L = {stError: error => `Error: ${error}`, nqcSent: 'Sent', nqcNoTower: 'No tower',
        export8086ComDone: bytes => `Saved ${bytes}`, export8086ImgDone: bytes => `Saved ${bytes}`,
        run8086Failed: String};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.saveFileName = () => 'main.c';
    editor.lib = async () => ({default: class { parse () {} }});
    editor._download = (name, data, mime, options) => downloadBlob(name, new Blob([data], {type: mime}), options);
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
    };
    editor.syncCodeRunRoute();
    return editor;
}

const nqcProgram = {ok: true, log: '', bytes: Uint8Array.of(42)};

test('a late source save can neither present a second dialog nor report over the newer request', async () => {
    const saves = [];
    const editor = fixture({lang: 'c', machine: 'arduino-uno', downloadBlob: (name, blob, {isCurrent}) => {
        const dialog = Promise.withResolvers();
        saves.push({name, blob, isCurrent, ...dialog});
        return dialog.promise;
    }});
    const old = editor.saveCodeFile();
    assert.equal(saves[0].isCurrent(), true);
    editor.setState({buffers: {...editor.state.buffers, c: 'int main(void) { return 7; }'}});
    assert.equal(saves[0].isCurrent(), false);
    const current = editor.saveCodeFile();
    assert.equal(saves[1].isCurrent(), true);
    assert.equal(await saves[1].blob.text(), 'int main(void) { return 7; }');
    saves[1].reject(new Error('Permission denied'));
    await current;
    saves[0].reject(new Error('Old save failed'));
    await old;
    assert.equal(editor.state.status, 'Error: Permission denied');
});

test('a stale NQC compilation never transfers bytes to the RCX', async () => {
    const compile = Promise.withResolvers();
    const editor = fixture({runtime: {nqcCompile: (code, target) => {
        assert.deepEqual([code, target], ['task main() {}', 'RCX2']);
        return compile.promise;
    }, rcxDownload: () => assert.fail('obsolete RCX write')}});
    const pending = editor.sendNqcToBrick();
    editor.setState({lang: 'c', libraryTarget: 'arduino-uno'});
    compile.resolve(nqcProgram);
    await pending;
    assert.equal(editor.state.busy, false);
});

for (const outcome of ['Sent', 'download failed', 'Error: Tower disconnected']) {
    test(`RCX returns from its programmer with ${outcome} and releases Code`, async () => {
        const runtime = {
            nqcCompile: async () => nqcProgram,
            async rcxDownload (bytes, options) {
                assert.equal(this, runtime);
                assert.deepEqual([...bytes], [42]);
                assert.deepEqual(options, {programSlot: 0});
                if (outcome.startsWith('Error:')) throw new Error('Tower disconnected');
                return outcome === 'Sent' ? {ok: true} : undefined;
            }
        };
        const editor = fixture({runtime});
        await editor.sendNqcToBrick();
        assert.equal(editor.state.status, outcome);
        assert.equal(editor.state.busy, false);
    });
}

for (const method of ['compileNqcToFile', 'sendNqcToBrick']) {
    test(`${method} releases the active NQC build when saving the file fails`, async () => {
        const editor = fixture({runtime: {nqcCompile: async () => nqcProgram}, downloadBlob: async (name, blob, options) => {
            assert.equal(name, 'program.rcx');
            assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [42]);
            assert.equal(options.isCurrent(), true);
            throw new Error('Save failed');
        }});
        await editor[method]();
        assert.equal(editor.state.status, 'Error: Save failed');
        assert.equal(editor.state.busy, false);
    });
}

for (const kind of ['com', 'img']) {
    test(`8086 ${kind} export awaits the actual save and reports a failure`, async () => {
        const picked = Promise.withResolvers();
        const dialog = Promise.withResolvers();
        const editor = fixture({lang: 'pseudocode', machine: 'i8086',
            downloadBlob: async (name, blob, {isCurrent}) => {
                picked.resolve({name, blob, isCurrent});
                return dialog.promise;
            }});
        const saving = editor.exportI8086(kind);
        const file = await picked.promise;
        try {
            assert.match(file.name, new RegExp(`\\.${kind}$`, 'i'));
            assert.equal(file.blob.size, kind === 'com' ? 2 : 1474560);
            assert.equal(editor.state.busy, true);
            assert.equal(file.isCurrent(), true);
        } finally {
            dialog.reject(new Error('Export failed'));
            await saving;
        }
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.status, 'Export failed');
    });
}
