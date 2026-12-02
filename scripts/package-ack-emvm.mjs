// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';

const source = '462a80f53c55852299be1eb69b6cbf90f46db029';
const directory = new URL('../overlay/scratch-gui/static/ack-emvm/', import.meta.url);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const assets = ['emvm.wasm', 'ACK-Copyright.txt'];
const manifest = new URL('manifest.json', directory);

if (process.argv[2] === '--check') {
    const installed = JSON.parse(readFileSync(manifest, 'utf8'));
    assert.equal(installed.source, source);
    for (const name of assets) assert.equal(sha256(readFileSync(new URL(name, directory))), installed.assets[name], name);
} else {
    assert.ok(process.argv[2], 'Pass a local ACK fork checkout containing the pinned revision.');
    const repo = resolve(process.argv[2]);
    const workspace = mkdtempSync(join(tmpdir(), 'brickwright-package-emvm-'));
    const run = (command, args) => execFileSync(command, args, {cwd: workspace});
    try {
        const version = run('emcc', ['--version']).toString().split('\n')[0];
        assert.match(version, /\b6\.0\.2\b/, 'Use the qualified emcc 6.0.2 toolchain');
        const inputs = {};
        for (const path of ['Copyright', 'util/emvm/emvm.c', 'util/emvm/emvm.h', 'util/emvm/gen_optab.py',
            'etc/ip_spec.t', 'h/em_table']) {
            const bytes = run('git', ['-C', repo, 'show', `${source}:${path}`]);
            inputs[path] = sha256(bytes);
            writeFileSync(join(workspace, basename(path)), bytes);
        }
        run('python3', ['gen_optab.py', 'ip_spec.t', 'em_table', 'optab.h']);
        run('emcc', ['-O2', '-ffreestanding', '-nostdlib', 'emvm.c', '-Wl,--no-entry', '-Wl,--allow-undefined',
            '-Wl,--export=emvm_run', '-Wl,--export=emvm_fault_pc', '-Wl,--export=emvm_fault_op',
            '-Wl,--export=emvm_bad_mon', '-o', 'emvm.wasm']);
        const files = {
            'emvm.wasm': readFileSync(join(workspace, 'emvm.wasm')),
            'ACK-Copyright.txt': readFileSync(join(workspace, 'Copyright'))
        };
        const imports = WebAssembly.Module.imports(new WebAssembly.Module(files['emvm.wasm']));
        assert.deepEqual(imports.map(({module, name, kind}) => `${module}.${name}:${kind}`).sort(),
            ['env.em_getc:function', 'env.em_image:function', 'env.em_putc:function']);
        for (const [name, bytes] of Object.entries(files)) writeFileSync(new URL(name, directory), bytes);
        writeFileSync(manifest, JSON.stringify({
            repository: 'https://github.com/CrispStrobe/ack', source, toolchain: version, inputs,
            assets: Object.fromEntries(Object.entries(files).map(([name, bytes]) => [name, sha256(bytes)]))
        }, null, 2) + '\n');
    } finally {
        rmSync(workspace, {recursive: true, force: true});
    }
}
