// SPDX-License-Identifier: BSD-3-Clause
// Replay the real production copy/minifier pipeline with the immutable compiler.
// Usage: BW_INTEGRATED_ROOT=/path/to/gui node this-file.mjs /path/to/crispbasic-git [output-directory]
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {parse} from 'acorn';
import {packageCrispBasicCompiler} from '../../../scripts/package-crispbasic-compiler.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const compilerRepository = process.argv[2];
assert.ok(compilerRepository, 'provide the local CrispBASIC Git repository containing the locked commit');
const output = path.resolve(process.argv[3] || path.join(root, '.build/compiler-webpack-replay'));
const baselineCommit = 'd3ad223f19da92574c96ca4318c256969e35d3fa';
const git = (cwd, ...args) => execFileSync('git', ['--no-replace-objects', '-C', cwd, ...args]);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const lockPath = path.join(root, 'crispbasic-compiler.lock.json');
const lockBytes = await readFile(lockPath), lock = JSON.parse(lockBytes);
assert.equal(git(compilerRepository, 'rev-parse', `${lock.commit}^{commit}`).toString().trim(), lock.commit);
const packageRoot = path.join(output, 'locked-source');
for (const name of Object.keys(lock.files)) {
    const bytes = git(compilerRepository, 'show', `${lock.commit}:${name}`);
    await mkdir(path.dirname(path.join(packageRoot, name)), {recursive: true});
    await writeFile(path.join(packageRoot, name), bytes);
}
const context = path.join(output, 'context');
const staged = path.join(context, 'static/crispbasic-compiler');
await packageCrispBasicCompiler({packageRoot, destination: staged, lockPath});
await packageCrispBasicCompiler({destination: staged, lockPath, check: true});
const neighbor = '/* an unprotected copied module must still be optimized */\nexport const value = 1 + 2;\n';
await mkdir(path.join(context, 'static/crispbasic-compiler-other'), {recursive: true});
await writeFile(path.join(context, 'static/crispbasic-compiler-other/neighbor.mjs'), neighbor);
await writeFile(path.join(context, 'entry.js'), 'globalThis.compilerCopyReplay = true;\n');

const gui = createRequire(path.join(process.env.BW_INTEGRATED_ROOT || path.join(root, 'packages/scratch-gui'), 'package.json'));
const webpack = gui('webpack'), CopyWebpackPlugin = gui('copy-webpack-plugin');
function* nodes(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type) yield node;
    for (const child of Object.values(node)) yield* nodes(child);
}
const property = (node, name) => node?.properties?.find(item => !item.computed && item.key?.name === name)?.value;
async function emit(label, config) {
    const ast = parse(config, {ecmaVersion: 'latest', sourceType: 'script'});
    const binding = ast.body.filter(node => node.type === 'VariableDeclaration')
        .flatMap(node => node.declarations).find(node => node.id.name === 'preserveProofAssetInfo');
    assert.equal(binding?.init.type, 'ArrowFunctionExpression');
    const info = new Function(`return (${config.slice(binding.init.start, binding.init.end)});`)();
    const patterns = [...nodes(ast)].filter(node => node.type === 'NewExpression' && node.callee.name === 'CopyWebpackPlugin')
        .flatMap(node => property(node.arguments[0], 'patterns')?.elements || [])
        .filter(node => property(node, 'from')?.value === 'static' && property(node, 'to')?.value === 'static');
    assert.equal(patterns.length, 1);
    assert.equal(property(patterns[0], 'info')?.name, 'preserveProofAssetInfo');
    const pattern = new Function('process', 'preserveProofAssetInfo',
        `return (${config.slice(patterns[0].start, patterns[0].end)});`)({env: {}}, info);
    const directory = path.join(output, label);
    const compiler = webpack({mode: 'production', context, entry: './entry.js',
        output: {path: directory, filename: 'gui.[contenthash:8].js'},
        plugins: [new CopyWebpackPlugin({patterns: [pattern]})]});
    const stats = await new Promise((resolve, reject) => compiler.run((error, result) =>
        compiler.close(closeError => error || closeError ? reject(error || closeError) : resolve(result))));
    assert.equal(stats.hasErrors(), false, stats.toString({all: false, errors: true}));
    const files = [];
    for (const name of [...Object.keys(lock.files), 'manifest.json']) {
        const before = await readFile(path.join(staged, name));
        const after = await readFile(path.join(directory, 'static/crispbasic-compiler', name));
        files.push({path: name, sourceBytes: before.length, sourceSha256: sha256(before),
            emittedBytes: after.length, emittedSha256: sha256(after), identical: before.equals(after)});
    }
    const adjacent = await readFile(path.join(directory, 'static/crispbasic-compiler-other/neighbor.mjs'));
    assert.notEqual(adjacent.toString(), neighbor, 'the production optimizer must actually execute');
    let verificationError = null;
    try { await packageCrispBasicCompiler({destination: path.join(directory, 'static/crispbasic-compiler'), lockPath, check: true}); }
    catch (error) { verificationError = error.message; }
    return {directory, configSha256: sha256(config), files, verificationError,
        neighboringAsset: {sourceSha256: sha256(neighbor), emittedSha256: sha256(adjacent), optimized: true}};
}

const baselineConfig = git(root, 'show', `${baselineCommit}:overlay/scratch-gui/webpack.config.js`).toString();
const correctedConfig = await readFile(path.join(root, 'overlay/scratch-gui/webpack.config.js'), 'utf8');
assert.equal(await readFile(path.join(root, 'packages/scratch-gui/webpack.config.js'), 'utf8'), correctedConfig);
const baseline = await emit('baseline', baselineConfig);
assert.match(baseline.verificationError || '', /does not match locked commit.*src\/compiler\/index\.mjs/);
const corrected = await emit('corrected', correctedConfig);
assert.equal(corrected.verificationError, null);
assert.equal(corrected.files.length, 6);
assert.ok(corrected.files.every(file => file.identical));
const entry = path.join(corrected.directory, 'static/crispbasic-compiler/src/compiler/index.mjs');
const {compileSource} = await import(pathToFileURL(entry).href);
const basic = 'PRINT "compiler asset bytes survived"\nEND\n';
const c = compileSource(basic, {filename: 'webpack-copy.bas', target: 'native'}).c;
const cPath = path.join(output, 'webpack-copy.c'), executable = path.join(output, 'webpack-copy');
await writeFile(cPath, c);
execFileSync('cc', ['-std=c99', '-O2', cPath, '-lm', '-o', executable]);
const stdout = execFileSync(executable);
assert.equal(stdout.toString(), 'compiler asset bytes survived\r\n');
await writeFile(path.join(output, 'LICENSE.crispbasic.txt'), await readFile(path.join(packageRoot, 'LICENSE')));
const report = {
    schemaVersion: 1,
    qualification: 'real-locked-compiler-production-copy',
    sourceCommit: git(root, 'rev-parse', 'HEAD').toString().trim(),
    baselineCommit,
    compilerCommit: lock.commit,
    lockSha256: sha256(lockBytes),
    tools: {node: process.version, webpack: gui('webpack/package.json').version,
        copyWebpackPlugin: gui('copy-webpack-plugin/package.json').version,
        terserWebpackPlugin: gui('terser-webpack-plugin/package.json').version,
        cc: execFileSync('cc', ['--version']).toString().split('\n')[0]},
    baseline,
    corrected,
    generatedProgram: {source: basic, cBytes: Buffer.byteLength(c), cSha256: sha256(c),
        executableBytes: (await readFile(executable)).length, executableSha256: sha256(await readFile(executable)),
        stdoutHex: stdout.toString('hex'), exitCode: 0},
    limits: ['This bounded webpack build does not build or boot the entire GUI.',
        'The full hosted production build and browser checks remain separate mandatory gates.',
        'No compiler source, source pin, byte-size lock, SHA-256 verifier, firmware or hardware behavior was changed.']
};
await writeFile(path.join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({baselineRejected: true, authenticCompilerFilesPreserved: 5,
    manifestPreserved: true, neighborStillOptimized: true, generatedNativeProgramExit: 0,
    report: path.join(output, 'results.json')}));
