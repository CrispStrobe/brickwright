// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {parse} from 'acorn';
import {packageCrispBasicCompiler} from '../../scripts/package-crispbasic-compiler.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const gui = createRequire(path.join(process.env.BW_INTEGRATED_ROOT ||
    path.join(root, 'packages/scratch-gui'), 'package.json'));
const webpack = gui('webpack'), CopyWebpackPlugin = gui('copy-webpack-plugin');
const config = await readFile(path.join(root, 'overlay/scratch-gui/webpack.config.js'), 'utf8');
const ast = parse(config, {ecmaVersion: 'latest', sourceType: 'script'});
const binding = ast.body.filter(node => node.type === 'VariableDeclaration')
    .flatMap(node => node.declarations).find(node => node.id.name === 'preserveProofAssetInfo');
assert.equal(binding?.init.type, 'ArrowFunctionExpression');
const expression = config.slice(binding.init.start, binding.init.end);
const policy = source => new Function(`return (${source});`)();
function* nodes(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type) yield node;
    for (const child of Object.values(node)) yield* nodes(child);
}
const property = (node, name) => node?.properties?.find(item => !item.computed && item.key?.name === name)?.value;
const patterns = [...nodes(ast)].filter(node => node.type === 'NewExpression' &&
    node.callee.type === 'Identifier' && node.callee.name === 'CopyWebpackPlugin')
    .flatMap(node => property(node.arguments[0], 'patterns')?.elements || [])
    .filter(node => property(node, 'from')?.value === 'static' && property(node, 'to')?.value === 'static');
assert.equal(patterns.length, 1, 'one shipping copy pattern owns the static assets');
assert.equal(property(patterns[0], 'info')?.name, 'preserveProofAssetInfo');
const patternText = config.slice(patterns[0].start, patterns[0].end);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function build(t, source = expression) {
    const directory = await mkdtemp(path.join(tmpdir(), 'compiler-emitted-assets-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const packageRoot = path.join(directory, 'source');
    // These are deliberately synthetic packaging inputs, not a BASIC semantic oracle.
    const contents = {
        'src/compiler/index.mjs': '/* exact compiler entry bytes */\nexport function compileSource() { return {c: "pinned"}; }\n',
        'src/compiler/runtime.mjs': '/* exact runtime bytes */\nexport const runtime = "int main(void) { return 0; }\\n";\n',
        'src/compiler/platform.mjs': '/* exact platform bytes */\nexport const platform = "native";\n',
        'src/compiler/compact.mjs': '{}\n',
        'src/compiler/compact-platforms.mjs': '{}\n',
        'src/compiler/extended-platforms.mjs': '{}\n',
        'src/compiler/freestanding-platforms.mjs': '{}\n',
        'src/compiler/sdk-platform.mjs': '{}\n',
        'src/compiler/sdk-boards.json': '{}\n',
        'src/source.mjs': '/* exact source module bytes */\nexport const source = "pinned source";\n',
        LICENSE: 'BSD-3-Clause synthetic packaging fixture\n'
    };
    for (const [name, text] of Object.entries(contents)) {
        await mkdir(path.dirname(path.join(packageRoot, name)), {recursive: true});
        await writeFile(path.join(packageRoot, name), text);
    }
    const lockPath = path.join(directory, 'compiler.lock.json');
    await writeFile(lockPath, JSON.stringify({schemaVersion: 1,
        repository: 'https://example.invalid/synthetic-compiler.git', commit: 'a'.repeat(40),
        files: Object.fromEntries(Object.entries(contents).map(([name, text]) => [name,
            {bytes: Buffer.byteLength(text), sha256: digest(text)}]))}));
    const staged = path.join(directory, 'static/crispbasic-compiler');
    await packageCrispBasicCompiler({packageRoot, destination: staged, lockPath});
    const neighbor = '/* ordinary copied code must still be optimized */\nexport const neighboringAsset = 1 + 2;\n';
    await mkdir(path.join(directory, 'static/crispbasic-compiler-other'));
    await writeFile(path.join(directory, 'static/crispbasic-compiler-other/ordinary.mjs'), neighbor);
    await writeFile(path.join(directory, 'entry.js'), 'globalThis.compilerAssetFixture = true;\n');
    const pattern = new Function('process', 'preserveProofAssetInfo', `return (${patternText});`)(
        {env: {}}, policy(source));
    const output = path.join(directory, 'build');
    const compiler = webpack({mode: 'production', context: directory, entry: './entry.js',
        output: {path: output, filename: 'gui.js'}, plugins: [new CopyWebpackPlugin({patterns: [pattern]})]});
    const stats = await new Promise((resolve, reject) => compiler.run((error, result) =>
        compiler.close(closeError => error || closeError ? reject(error || closeError) : resolve(result))));
    assert.equal(stats.hasErrors(), false, stats.toString({all: false, errors: true}));
    return {contents, lockPath, staged, output, neighbor};
}

test('production webpack preserves all compiler files and its manifest byte for byte', async t => {
    const f = await build(t);
    const destination = path.join(f.output, 'static/crispbasic-compiler');
    await packageCrispBasicCompiler({destination, lockPath: f.lockPath, check: true});
    for (const name of [...Object.keys(f.contents), 'manifest.json']) {
        assert.deepEqual(await readFile(path.join(destination, name)), await readFile(path.join(f.staged, name)), name);
    }
    assert.equal((await import(pathToFileURL(path.join(destination, 'src/compiler/index.mjs')).href)).compileSource().c, 'pinned');
    assert.notEqual(await readFile(path.join(f.output, 'static/crispbasic-compiler-other/ordinary.mjs'), 'utf8'), f.neighbor,
        'unrelated copied JavaScript still traverses the real production optimizer');
});

test('omitting compiler byte preservation reproduces the emitted-source integrity failure', async t => {
    const needle = "'static/crispbasic-compiler/'";
    assert.equal(expression.split(needle).length, 2);
    const f = await build(t, expression.replace(needle, "'static/crispbasic-compiler-omitted/'"));
    await assert.rejects(packageCrispBasicCompiler({destination: path.join(f.output, 'static/crispbasic-compiler'),
        lockPath: f.lockPath, check: true}), /does not match locked commit.*src\/compiler\/index\.mjs/);
});

test('compiler preservation stays scoped and both shipping webpack configurations agree', async () => {
    assert.equal(await readFile(path.join(root, 'packages/scratch-gui/webpack.config.js'), 'utf8'), config);
    const info = policy(expression);
    assert.equal(info({filename: String.raw`static\crispbasic-compiler\src\compiler\index.mjs`}).minimized, true);
    for (const filename of ['gui.js', 'chunks/crispbasic-compiler.mjs', 'static/crispbasic-compiler.mjs',
        'static/crispbasic-compiler-other/index.mjs', 'static/crispbasic-compilers/index.mjs']) {
        assert.equal(info({filename}).minimized, undefined, filename);
    }
});
