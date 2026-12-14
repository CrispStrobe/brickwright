// SPDX-License-Identifier: BSD-3-Clause
// Use the editor's actual initial state, source adapters and persistence methods.
// Only browser preference storage and the VM/render boundary are supplied here.
import {parse} from '@babel/parser';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {ControllerPanel} from 'bw-board/controller.js';
import {serializeControllerPanel} from '../../overlay/scratch-gui/src/lib/controller-inputs.js';
import {attachBrickwrightState} from '../../overlay/scratch-gui/src/lib/bw-project-bundle.js';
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

const matchingNodes = (root, matches) => {
    const result = [];
    const visit = node => {
        if (!node || typeof node !== 'object') return;
        if (typeof node.type === 'string' && matches(node)) result.push(node);
        for (const value of Object.values(node)) {
            if (Array.isArray(value)) value.forEach(visit);
            else if (value && typeof value === 'object' && typeof value.type === 'string') visit(value);
        }
    };
    visit(root);
    return result;
};
const codeCollectors = matchingNodes(parsed, node => node.type === 'AssignmentExpression' &&
    node.left.type === 'MemberExpression' && node.left.object.type === 'ThisExpression' &&
    node.left.property.name === '_onBundleCollect' && node.right.type === 'ArrowFunctionExpression');
if (codeCollectors.length !== 1) throw new Error('Expected the Code editor\'s actual project collect callback.');
const codeCollector = codeCollectors[0].right;
const createCodeCollector = new Function(`return (${source.slice(codeCollector.start, codeCollector.end)});`);

const gui = readFileSync(new URL('../../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
const guiParsed = parse(gui, {sourceType: 'module', plugins: ['jsx']});
const registersControllerCollect = node => node.type === 'CallExpression' &&
    node.callee.type === 'MemberExpression' && node.callee.object.name === 'window' &&
    node.callee.property.name === 'addEventListener' && node.arguments[0]?.value === 'bw-project-bundle-collect' &&
    node.arguments[1]?.name === 'collect';
const collectEffects = matchingNodes(guiParsed, node => node.type === 'CallExpression' &&
    node.callee.type === 'MemberExpression' && node.callee.object.name === 'React' &&
    node.callee.property.name === 'useEffect' && node.arguments[0]?.type === 'ArrowFunctionExpression' &&
    matchingNodes(node.arguments[0], registersControllerCollect).length === 1);
if (collectEffects.length !== 1) throw new Error('Expected the GUI\'s actual Controller project collect effect.');
const collectEffect = collectEffects[0].arguments[0];
// Execute the whole real effect: its collect callback, onChanged handler and
// cleanup all share the same actual Controller serializer and storage boundary.
const installControllerCollector = new Function('props', 'controllerPanel', 'serializeControllerPanel',
    'localStorage', 'window', `return (${gui.slice(collectEffect.start, collectEffect.end)})();`);

export function nativeArcadeEditor ({code, storage = new Map()} = {}) {
    const localStorage = {
        get length () { return storage.size; },
        key: index => [...storage.keys()][index] ?? null,
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: key => storage.delete(key)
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
    return {editor, storage, localStorage};
}

export const NATIVE_ARCADE_PROJECT_DATE = '2026-12-14T00:00:00.000Z';
export const NATIVE_ARCADE_PROJECT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" ' +
    'viewBox="0 0 480 360"><rect width="480" height="360" fill="#ffffff"/></svg>\n';

/** Ordinary Scratch context remains in the SB3 beside the authored Code tab. */
export function nativeArcadeProjectContext ({svg = NATIVE_ARCADE_PROJECT_SVG} = {}) {
    const bytes = Buffer.from(svg);
    const assetId = createHash('md5').update(bytes).digest('hex');
    const filename = `${assetId}.svg`;
    return {
        project: {targets: [{isStage: true, name: 'Stage', variables: {}, lists: {}, broadcasts: {},
            blocks: {}, comments: {}, currentCostume: 0,
            costumes: [{assetId, name: 'backdrop1', md5ext: filename, dataFormat: 'svg', bitmapResolution: 1,
                rotationCenterX: 240, rotationCenterY: 180}], sounds: [], volume: 100, layerOrder: 0,
            tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null}],
        monitors: [], extensions: [], meta: {semver: '3.0.0'}},
        files: {[filename]: bytes}
    };
}

let savingProject = false;

/** Run actual editor/GUI save collectors and the project's real SB3 producer. */
export async function saveNativeArcadeEditorProject ({editor, localStorage}, {
    context = nativeArcadeProjectContext(), controller = new ControllerPanel()
} = {}) {
    if (savingProject) throw new Error('The saved-project fixture requires serial browser-state ownership.');
    savingProject = true;
    const priorGlobals = new Map(['localStorage', 'window', 'CustomEvent'].map(name =>
        [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const listeners = new Map(), events = [];
    const window = {
        addEventListener (name, listener) {
            if (!listeners.has(name)) listeners.set(name, new Set());
            listeners.get(name).add(listener);
        },
        removeEventListener (name, listener) { listeners.get(name)?.delete(listener); },
        dispatchEvent (event) {
            events.push(event.type);
            for (const listener of [...(listeners.get(event.type) || [])]) listener(event);
            return true;
        }
    };
    const props = {vm: {runtime: {stc: {}}}};
    const collectCode = createCodeCollector.call(editor);
    let cleanup;
    try {
        const CustomEvent = class { constructor (type, options = {}) { this.type = type; this.detail = options.detail; } };
        for (const [name, value] of Object.entries({localStorage, window, CustomEvent})) {
            Object.defineProperty(globalThis, name, {configurable: true, enumerable: true, writable: true, value});
        }
        window.addEventListener('bw-project-bundle-collect', collectCode);
        cleanup = installControllerCollector(props, controller, serializeControllerPanel, localStorage, window);
        const zip = new JSZip().file('project.json', JSON.stringify(context.project));
        for (const [name, bytes] of Object.entries(context.files)) zip.file(name, bytes);
        const base = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
        const saved = await attachBrickwrightState(new Blob([base]), {
            now: () => new Date(NATIVE_ARCADE_PROJECT_DATE),
            mutateZip: archive => {
                // Normalize only transport timestamps. Every source, media and
                // sidecar byte still comes from its actual save producer.
                archive.forEach((_name, entry) => { entry.date = new Date(NATIVE_ARCADE_PROJECT_DATE); });
            }
        });
        return {bytes: Buffer.from(await saved.arrayBuffer()), events, runtime: props.vm.runtime};
    } finally {
        try { cleanup?.(); } finally {
            window.removeEventListener('bw-project-bundle-collect', collectCode);
            for (const [name, descriptor] of priorGlobals) {
                if (descriptor) Object.defineProperty(globalThis, name, descriptor);
                else delete globalThis[name];
            }
            savingProject = false;
        }
    }
}
