#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {parseArgs} from 'node:util';
import {bundleSDLIDE} from '../src/bundle-ide.mjs';

const help = 'Usage: npm run bundle:ide -- --runtime-pack STAGED_IDE --output FILE [--target TARGET] [--editor sdlide|touchide] [--readable-menus]\n' +
    'Package a locked, interpreter-backed IDE with a freshly built native launcher.\n' +
    'The output must be new. macOS signing uses the existing CRISP_BASIC_MACOS_* settings.\n';
try {
    const {values} = parseArgs({options: {'runtime-pack': {type: 'string'}, output: {type: 'string'},
        target: {type: 'string'}, editor: {type: 'string'}, 'readable-menus': {type: 'boolean'}, help: {type: 'boolean'}}, allowPositionals: false});
    if (values.help) console.log(help);
    else {
        if (!values['runtime-pack'] || !values.output) throw new Error('--runtime-pack and --output are required; see --help');
        console.log(JSON.stringify(await bundleSDLIDE({runtimePack: values['runtime-pack'], output: values.output,
            target: values.target, editor: values.editor, readableMenus: values['readable-menus']}), null, 2));
    }
} catch (error) {
    console.error('CrispBASIC IDE: ' + error.message);
    process.exitCode = 1;
}
