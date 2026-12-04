// SPDX-License-Identifier: BSD-3-Clause
// Supplemental replay: real webpack production copy/optimization of the admitted
// package. This is not a full GUI build or a browser/Code-route acceptance test.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {parse} from 'acorn';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const receipt = path.dirname(fileURLToPath(import.meta.url));
const reportPath = process.argv[2] || path.join(receipt, 'emitted-assets.json');
const gui = createRequire(path.join(root, 'packages/scratch-gui/package.json'));
const webpack = gui('webpack'), CopyWebpackPlugin = gui('copy-webpack-plugin');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = await readFile(path.join(receipt, 'pico-logo-browser-7b9519e.tar.gz'));
assert.equal(archive.length, 176423);
assert.equal(digest(archive), '68c1ae9ddc0e45c6e785875cccff58ca0fa07e36eae874a218b4b04e3c1bde37');
const expected = JSON.parse(execFileSync('python3', ['-c', `
import hashlib,io,json,sys,tarfile
with tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode='r:gz') as archive:
    entries=archive.getmembers()
    assert len(entries)==21 and all(e.isfile() for e in entries)
    print(json.dumps({e.name:{'bytes':e.size,'sha256':hashlib.sha256(archive.extractfile(e).read()).hexdigest()} for e in entries}))
`], {input: archive, encoding: 'utf8'}));
const config = await readFile(path.join(root, 'overlay/scratch-gui/webpack.config.js'), 'utf8');
assert.equal(await readFile(path.join(root, 'packages/scratch-gui/webpack.config.js'), 'utf8'), config);
const ast = parse(config, {ecmaVersion: 'latest', sourceType: 'script'});
const binding = ast.body.filter(n => n.type === 'VariableDeclaration')
    .flatMap(n => n.declarations).find(n => n.id.name === 'preserveProofAssetInfo');
assert.equal(binding?.init.type, 'ArrowFunctionExpression');
const expression = config.slice(binding.init.start, binding.init.end);
function* nodes(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type) yield node;
    for (const child of Object.values(node)) yield* nodes(child);
}
const property = (node, name) => node?.properties?.find(p => !p.computed && p.key?.name === name)?.value;
const patterns = [...nodes(ast)].filter(n => n.type === 'NewExpression' &&
    n.callee.type === 'Identifier' && n.callee.name === 'CopyWebpackPlugin')
    .flatMap(n => property(n.arguments[0], 'patterns')?.elements || [])
    .filter(n => property(n, 'from')?.value === 'static' && property(n, 'to')?.value === 'static');
assert.equal(patterns.length, 1);
assert.equal(property(patterns[0], 'info')?.name, 'preserveProofAssetInfo');
const patternText = config.slice(patterns[0].start, patterns[0].end);
const candidateInputs = {};
for (const name of ['pico-logo-browser.lock.json', 'scripts/package-pico-logo.mjs',
    'test/pico-logo-package.test.mjs', 'overlay/scratch-gui/webpack.config.js',
    'packages/scratch-gui/webpack.config.js']) {
    candidateInputs[name] = digest(await readFile(path.join(root, name)));
}

async function inventory(directory, prefix = '') {
    const result = {};
    for (const entry of await readdir(directory, {withFileTypes: true})) {
        const name = prefix + entry.name;
        assert.ok(!entry.isSymbolicLink(), name);
        if (entry.isDirectory()) Object.assign(result, await inventory(path.join(directory, entry.name), name + '/'));
        else {
            assert.ok(entry.isFile(), name);
            const bytes = await readFile(path.join(directory, entry.name));
            result[name] = {bytes: bytes.length, sha256: digest(bytes)};
        }
    }
    return result;
}

const temporary = await mkdtemp(path.join(tmpdir(), 'logo-emitted-'));
const report = {schema: 'pico-logo-emitted-package-v1', node: process.version,
    webpack: gui('webpack/package.json').version, copyWebpackPlugin: gui('copy-webpack-plugin/package.json').version,
    qualification: 'production static-copy and optimizer only; not a full GUI or browser result',
    archiveSha256: digest(archive), candidateInputs, cases: []};
try {
    const source = path.join(temporary, 'source');
    await mkdir(path.join(source, 'static'), {recursive: true});
    await cp(path.join(root, 'overlay/scratch-gui/static/pico-logo'), path.join(source, 'static/pico-logo'), {recursive: true});
    assert.deepEqual(await inventory(path.join(source, 'static/pico-logo')), expected);
    const neighbor = '/* neighboring assets still use the real optimizer */\nexport const answer = 20 + 22;\n';
    await mkdir(path.join(source, 'static/pico-logo-other'));
    await writeFile(path.join(source, 'static/pico-logo-other/ordinary.mjs'), neighbor);
    await writeFile(path.join(source, 'entry.js'), 'globalThis.logoAssetProbe = true;\n');
    const needle = "'static/pico-logo/'";
    assert.equal(expression.split(needle).length, 2);
    for (const [name, policy] of [['qualified-policy', expression],
        ['missing-policy-negative-control', expression.replace(needle, "'static/pico-logo-omitted/'")]]) {
        // The plugin schema uses instanceof Function, so compile the unchanged
        // expressions in this realm while supplying only the pattern's inputs.
        const pattern = vm.runInThisContext(`(process, preserveProofAssetInfo) => (${patternText})`)(
            {env: {}}, vm.runInThisContext(`(${policy})`));
        const output = path.join(temporary, name);
        const compiler = webpack({mode: 'production', context: source, entry: './entry.js',
            output: {path: output, filename: 'gui.js'}, plugins: [new CopyWebpackPlugin({patterns: [pattern]})]});
        const stats = await new Promise((resolve, reject) => compiler.run((error, result) =>
            compiler.close(closeError => error || closeError ? reject(error || closeError) : resolve(result))));
        assert.equal(stats.hasErrors(), false, stats.toString({all: false, errors: true}));
        const emitted = await inventory(path.join(output, 'static/pico-logo'));
        assert.deepEqual(Object.keys(emitted).sort(), Object.keys(expected).sort());
        const altered = Object.keys(expected).filter(member => emitted[member].sha256 !== expected[member].sha256);
        if (name === 'qualified-policy') assert.deepEqual(emitted, expected, 'all admitted bytes survive the real optimizer');
        else assert.ok(altered.includes('runtime/pico-logo.mjs'), 'removing the clause must expose altered runtime bytes');
        const optimized = await readFile(path.join(output, 'static/pico-logo-other/ordinary.mjs'), 'utf8');
        assert.notEqual(optimized, neighbor, 'nearby ordinary code remains optimized');
        report.cases.push({name, status: 'passed', admittedFiles: Object.keys(emitted).length,
            alteredMembers: altered, neighboringAssetChanged: true, emitted});
    }
    report.status = 'passed';
    await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
    console.log(JSON.stringify({status: report.status, cases: report.cases.map(({name, alteredMembers}) => ({name, alteredMembers})), report: reportPath}));
} finally {
    await rm(temporary, {recursive: true, force: true});
}
