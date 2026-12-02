// SPDX-License-Identifier: BSD-3-Clause
import {codeEditorMethod} from './code-document-editor.mjs';
import {createCodeRunFeedback} from '../../overlay/scratch-gui/src/lib/spike-arena/code-run-feedback.js';
import {encodeSource} from '../../overlay/scratch-gui/src/lib/spike-micropython/raw-repl.js';

const signatures = [
    'beginSpikeCodeRun () {',
    'cancelSpikeCodeRun () {',
    'async spikeCodeArena (run, name) {',
    'async startSpikeCodeFirmware (run, pane, {source = null, running, completed, failure}) {',
    'async runOnNuttxPython () {',
    'async runOnMicroPythonImage () {',
    'async runOnSpikeFirmware () {',
    'async runOnSpike3 () {',
    'stopSpike3 () {'
];

export const spikeCodeMethods = source => signatures.map(signature => codeEditorMethod(source, signature)).join('\n')
    .replace("const {encodeSource} = await import('../../lib/spike-micropython/raw-repl.js');", '');

export function spikeCodeMethod (source, method, window, change = value => value) {
    const body = change(spikeCodeMethods(source));
    const Dispatcher = new Function('window', 'createCodeRunFeedback', 'encodeSource',
        `return class {${body}}`)(window, createCodeRunFeedback, encodeSource);
    return function (...args) {
        for (const name of Object.getOwnPropertyNames(Dispatcher.prototype)) {
            if (name !== 'constructor') this[name] = Dispatcher.prototype[name];
        }
        return this[method](...args);
    };
}
