// SPDX-License-Identifier: BSD-3-Clause
// One self-contained browser player. Source and worker are built from the same
// checkout. The guided launcher adapts CHAIN in bundled listings only.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFile, rename, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crisplibRuntimeNotices} from '../src/crisplib-json-package.mjs';
import {germanStarterSource} from './electron-starter-locale.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = 'examples/electron-starter/';
const read = name => readFile(resolve(root, name));
const json = async name => JSON.parse(await read(name));
const sha = data => createHash('sha256').update(data).digest('hex');
const moduleURL = data => 'data:text/javascript;base64,' + Buffer.from(data).toString('base64');
const compile = async path => (await build({
    absWorkingDir: root, entryPoints: [path], write: false, platform: 'browser',
    minify: true, bundle: true, format: 'esm', external: ['node:*']
})).outputFiles[0].text;

export async function packageStarterWeb() {
    const [manifest, cards, template, page, worker, receipt, glue, wasm, toolchain] = await Promise.all([
        json(base + 'manifest.json'), json(base + 'de/activities.json'), read(base + 'web/index.html'),
        compile(base + 'web/player.mjs'), compile('src/wasm-worker.mjs'), json('.build/wasm/build.json'),
        read('.build/wasm/crispbasic.mjs'), read('.build/wasm/crispbasic.wasm'), json('wasm/toolchain.lock.json')
    ]);
    if (sha(glue) !== receipt.moduleSha256 || sha(wasm) !== receipt.wasmSha256 || !WebAssembly.validate(wasm)) {
        throw Error('WASM runtime does not match its build receipt. Run npm run build:wasm.');
    }
    const files = {'manifest.json': manifest, 'de/activities.json': cards};
    const inputs = await Promise.all(manifest.programs.map(async ({id, file}) => {
        const [source, dictionary] = await Promise.all([read(base + file), json(base + 'de/' + id + '.json')]);
        germanStarterSource(source.toString(), id, dictionary, manifest.programs, cards);
        return {[file]: source.toString(), ['de/' + id + '.json']: dictionary};
    }));
    for (const input of inputs) Object.assign(files, input);
    const notices = await Promise.all(['LICENSE', 'native/BBCSDL-LICENSE.txt', ...toolchain.emscripten.notices.map(n => n.path)]
        .map(async path => path + '\n' + await read(path)));
    for (const {name, bytes} of crisplibRuntimeNotices(wasm, receipt, resolve(root, '.build/wasm'))) {
        notices.push(name + '\n' + bytes.toString());
    }
    // Data URLs also work when opening a saved file with an opaque origin.
    const factory = 'import create from ' + JSON.stringify(moduleURL(glue)) + ';\n' +
        'const wasmBinary=Uint8Array.from(atob("' + wasm.toString('base64') + '"),c=>c.charCodeAt(0));\n' +
        'export default options=>create({...options,wasmBinary,locateFile:path=>path});';
    const assets = {files, runtime: {workerURL: moduleURL(worker), moduleURL: moduleURL(factory)},
        notices: ['CrispBASIC uses a modified BBCSDL interpreter (' + receipt.upstreamCommit + ').', ...notices].join('\n\n')};
    const tag = '<script type="module" src="./player.mjs"></script>';
    if (!template.includes(tag)) throw Error('Missing player entry point');
    const embedded = JSON.stringify(assets).replaceAll('<', '\\u003c');
    const html = template.toString().replace(tag, () =>
        '<script type="application/json" id="offline">' + embedded + '</script>\n' +
        '<script type="module">' + page.replace(/<\/script/gi, '<\\/script') + '</script>');
    const output = resolve(root, '.build/Electron-Starter.html');
    const temporary = output + '.' + process.pid;
    await writeFile(temporary, html, {flag: 'wx'});
    await rename(temporary, output);
    return output;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    console.log(await packageStarterWeb());
}
