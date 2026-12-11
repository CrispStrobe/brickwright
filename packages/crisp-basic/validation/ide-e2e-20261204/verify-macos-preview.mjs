#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFile, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {constants} from 'node:fs';
import {copyFile, lstat, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs, promisify} from 'node:util';
import {makeHello} from './make-hello.mjs';

const {values, positionals: paths} = parseArgs({allowPositionals: true, options: {'zip-dir': {type: 'string'}}});
if (process.platform !== 'darwin' || !paths.length || paths.some(path => !path.endsWith('.app')))
    throw new Error('Usage on macOS: node verify-macos-preview.mjs [--zip-dir OUTPUT_DIR] PREVIEW.app [PREVIEW.app ...]');
const output = values['zip-dir'] === undefined ? undefined : resolve(values['zip-dir']);

const run = promisify(execFile);
const markers = new Map([['SDLIDE', 'SDLIDE version'], ['touchide', 'hello.bbc']]);
for (const path of paths) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic relocated preview '));
    try {
        const archive = join(directory, basename(path) + '.zip');
        const relocated = join(directory, 'Relocated Preview');
        const app = join(relocated, basename(path));
        if (output) {
            await run('/usr/bin/ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', resolve(path), archive]);
            await run('/usr/bin/ditto', ['-x', '-k', archive, relocated]);
        } else {
            await run('/usr/bin/ditto', [resolve(path), app]);
        }
        await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
        const contents = join(app, 'Contents'), resources = join(contents, 'Resources');
        const {name, inProcess} = JSON.parse(await readFile(join(resources, 'program.json'), 'utf8'));
        const marker = markers.get(name);
        assert.ok(inProcess && marker, 'Expected a compiled in-process SDLIDE or TouchIDE preview');

        const state = join(directory, 'Preview State');
        const workspace = join(state, name + ' In Process', 'Workspace');
        const localAddin = name === 'SDLIDE' ? makeHello(' local add-in') : undefined;
        if (localAddin) {
            await mkdir(workspace, {recursive: true});
            await writeFile(join(workspace, 'crossref.bbc'), localAddin);
        }
        const startedAt = performance.now();
        const child = spawn(join(contents, 'MacOS', 'launch'), [], {cwd: directory, stdio: ['ignore', 'pipe', 'pipe'],
            env: {...process.env, PATH: '/usr/bin:/bin', CRISPBASIC_IDE_PREVIEW_HOME: state, CRISPBASIC_IDE_PREVIEW_HEADLESS: '1',
                CRISP_BASIC_VDU_STDOUT: '1', NSUnbufferedIO: 'YES'}});
        const closed = once(child, 'close');
        let stderr = '';
        child.stderr.setEncoding('utf8').on('data', chunk => { stderr = (stderr + chunk).slice(-4096); });
        const rendered = new Promise(ready => {
            let tail = '';
            child.stdout.setEncoding('latin1').on('data', chunk => {
                const text = tail + chunk;
                if (text.includes(marker)) ready(performance.now() - startedAt);
                tail = text.slice(1 - marker.length);
            });
        });

        let elapsed, result, rendererPid, rendererDirectory;
        try {
            elapsed = await Promise.race([
                rendered,
                closed.then(([code, signal]) => { throw new Error(name + ' exited before rendering (' + (code ?? signal) + ') ' + stderr); }),
                delay(60000, null, {ref: false})
            ]);
            assert.notEqual(elapsed, null, name + ' did not render within 60 seconds. ' + stderr);
            assert.deepEqual(await readFile(join(workspace, 'hello.bbc')), await readFile(join(resources, 'hello.bbc')));
            if (localAddin) {
                assert.ok((await readFile(join(workspace, 'crossref.bbc'))).equals(localAddin),
                    'Launching SDLIDE preserves the workspace add-in');
                assert.deepEqual(await readFile(join(workspace, 'SDLIDE.bmp')),
                    await readFile(join(resources, 'program', 'SDLIDE.bmp')), 'Launching SDLIDE seeds missing companions');
            }
            const {stdout: children} = await run('/usr/bin/pgrep', ['-P', String(child.pid)]);
            assert.match(children.trim(), /^\d+$/, 'Expected exactly one renderer child');
            rendererPid = Number(children.trim());
            const {stdout: renderer} = await run('/bin/ps', ['-ww', '-p', String(rendererPid), '-o', 'command=']);
            const rendererPath = renderer.trim();
            assert.match(rendererPath, /^\/(?:private\/)?tmp\/crispbasic-ide-[^/]+\/bbcsdl$/);
            rendererDirectory = dirname(rendererPath);
        } finally {
            if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
            result = await Promise.race([closed, delay(12000, null, {ref: false})]);
            if (result === null) {
                child.kill('SIGKILL');
                await closed;
            }
        }
        assert.deepEqual(result, [0, null], name + ' did not shut down cleanly. ' + stderr);
        assert.throws(() => process.kill(rendererPid, 0), {code: 'ESRCH'}, 'Renderer remains alive after shutdown');
        await assert.rejects(lstat(rendererDirectory), {code: 'ENOENT'}, 'The private runtime remains after shutdown');
        console.log(name + ' rendered after relocation with a valid signature (' + (elapsed / 1000).toFixed(2) + ' s)');
        if (output) {
            await mkdir(output, {recursive: true});
            const destination = join(output, basename(archive));
            await copyFile(archive, destination, constants.COPYFILE_EXCL);
            const sha256 = createHash('sha256').update(await readFile(destination)).digest('hex');
            console.log(sha256 + '  ' + destination);
        }
    } finally {
        await rm(directory, {recursive: true, force: true});
    }
}
