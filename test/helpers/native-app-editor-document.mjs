// SPDX-License-Identifier: BSD-3-Clause
// Use the editor's actual initial state, source adapters and persistence methods.
// Only browser preference storage and the VM/render boundary are supplied here.
import {parse} from '@babel/parser';
import {codeDocumentEditorClass, codeDocumentLabels, codeEditorMethod} from './code-document-editor.mjs';
import {readPseudocodeImporterSource} from '../../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const parsed = parse(source, {sourceType: 'module', plugins: ['jsx']});
const importer = parsed.program.body.find(node => node.type === 'ClassDeclaration' &&
    node.id?.name === 'PseudocodeImporter');
const constructor = importer?.body.body.find(node => node.kind === 'constructor');
const initializer = constructor?.body.body.find(node => node.type === 'ExpressionStatement' &&
    node.expression.type === 'AssignmentExpression' && node.expression.left.type === 'MemberExpression' &&
    node.expression.left.object.type === 'ThisExpression' && node.expression.left.property.name === 'state')
    ?.expression.right;
if (initializer?.type !== 'ObjectExpression') throw new Error('The Code constructor state initializer is missing.');
// This evaluates the complete actual initializer, including basicLineNumbers:
// its constructor value differs from codeGenerationOptions' missing-state fallback.
const initialState = new Function('props', 'readExtraLangs', 'LANG_LABEL', 'localStorage', 'window', 'navigator',
    `return (${source.slice(initializer.start, initializer.end)});`);
const methods = ['activeCode () {', 'setActiveCode (text, onChange) {',
    'readAutosave () {', 'writeAutosave () {', 'setGenOpt (patch, {quiet = false} = {}) {']
    .map(signature => codeEditorMethod(source, signature)).join('\n');

export function nativeArcadeEditor ({code, storage = new Map()} = {}) {
    const localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value))
    };
    const Editor = codeDocumentEditorClass(source, methods, {localStorage, BW_AUTOSAVE_KEY: 'bw-code-autosave'});
    const editor = new Editor();
    const props = {vm: {}};
    Object.assign(editor, {
        props, state: initialState(props, () => [], codeDocumentLabels, localStorage, undefined, undefined),
        _unmounted: false,
        invalidateArcadeReport () {},
        setState (update, done) {
            const patch = typeof update === 'function' ? update(this.state) : update;
            if (patch) this.state = {...this.state, ...patch};
            done?.();
        }
    });
    if (code !== undefined) editor.setState(editor.authoredCodeState('javascript', code, 'arcade'));
    return {editor, storage};
}
