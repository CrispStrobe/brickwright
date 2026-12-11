// SPDX-License-Identifier: BSD-3-Clause
import {build} from 'esbuild';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {classicSource, starterWorkshops, withAssembly} from '../examples/assembler/electron-starter.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFile(join(root, name), 'utf8');
const lab = 'examples/assembler/lab/';
async function bundle(file, define = {}) {
    const {outputFiles} = await build({
        absWorkingDir: root, entryPoints: [file], bundle: true, format: 'esm',
        minify: true, write: false, target: 'es2022', platform: 'browser', external: ['node:worker_threads'],
        define: {...define, process: 'undefined'}, charset: 'utf8'
    });
    return outputFiles[0].text;
}
const comparisons = process.argv.includes('--comparisons');
const descent = process.argv.includes('--marslander');
const expandedFirst = process.argv.includes('--expanded');
const liveFirst = expandedFirst || process.argv.includes('--live');
const electronFirst = liveFirst || process.argv.includes('--electron');
const [worker, html, css, multiply, parameters, flag, z80Multiply, z80Table, mos, line, real, z80Real,
    copyright, supplier, electron, workshops] = await Promise.all([
    bundle('src/assembler/debug-worker.mjs'), read(lab + 'index.html'), read(lab + 'style.css'),
    read('examples/assembler/nmos6502/multiply.bas'), read('examples/assembler/nmos6502/parameters.bas'),
    read('examples/assembler/w65c02/flag.bas'), read('examples/assembler/z80/multiply.bas'),
    read('examples/assembler/z80/table.bas'), read('examples/assembler/nmos6502/mos.bas'),
    read('examples/assembler/nmos6502/line.bas'), read('examples/assembler/nmos6502/real.bas'),
    read('examples/assembler/z80/real.bas'), read('LICENSE'), read('src/assembler/bw-board/LICENSE'),
    Promise.all(['pixels', 'colour', 'strings', 'keys', 'tone', 'irq'].map(async name =>
        [name, await read('examples/assembler/electron/' + name + '.bas')])),
    starterWorkshops.map(({id, title, input, hint, lang}) => [
        title, withAssembly(id, classicSource(id), lang), hint, id + (lang === 'de' ? '-de' : '') + '-6502.bas', input
    ])
]);
for (const {id, lang, title, source, input, hint} of expandedWorkshops) {
    workshops.push([title, source, hint, id + '-' + lang + '-expanded-6502.bas', input, {id, lang}]);
}
const script = await bundle(lab + 'main.mjs', {
    LAB_WORKER: JSON.stringify(worker), MULTIPLY: JSON.stringify(multiply), PARAMETERS: JSON.stringify(parameters),
    FLAG: JSON.stringify(flag), Z80_MULTIPLY: JSON.stringify(z80Multiply), Z80_TABLE: JSON.stringify(z80Table),
    MOS: JSON.stringify(mos), MOS_LINE: JSON.stringify(line), REAL: JSON.stringify(real), Z80_REAL: JSON.stringify(z80Real),
    ELECTRON: JSON.stringify(Object.fromEntries(electron)), ELECTRON_FIRST: JSON.stringify(electronFirst),
    LAB_START: JSON.stringify(comparisons ? 'dodgems' : descent ? 'marslander' : ''),
    EXPANDED_FIRST: JSON.stringify(expandedFirst), LIVE_FIRST: JSON.stringify(liveFirst), STARTER_WORKSHOPS: JSON.stringify(workshops),
    NOTICES: JSON.stringify('CrispBASIC\n\n' + copyright + '\n\nbw-board\n\n' + supplier)
});
const output = join(root, '.build', comparisons ? 'CrispBASIC-6502-Comparisons.html' : descent ? 'CrispBASIC-MARSLANDER.html' :
    expandedFirst ? 'CrispBASIC-Electron-Expanded.html' : liveFirst ? 'CrispBASIC-Electron-Live.html' :
        electronFirst ? 'CrispBASIC-Assembly-Lab-Electron.html' : 'CrispBASIC-6502-Lab.html');
await mkdir(dirname(output), {recursive: true});
const page = comparisons ? html.replace('CrispBASIC · Assembly Lab', 'CrispBASIC · 6502 Comparisons')
    .replace('<span>Assembly Lab</span>', '<span>6502 Labs</span>') : descent ? html.replace('CrispBASIC · Assembly Lab', 'CrispBASIC · MARSLANDER')
    .replace('<span>Assembly Lab</span>', '<span>MARSLANDER</span>') : html;
await writeFile(output, page.replace('/*CSS*/', () => css).replace('/*JS*/', () => script.replace(/<\/script/gi, '<\\/script')));
console.log(output);
