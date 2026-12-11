// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {compileSource} from '../../src/compiler/index.mjs';
import {verifyNativeCompiledExecutable} from '../../src/compiler-targets.mjs';

assert.equal(process.platform, 'win32');
assert.ok(['x64', 'arm64'].includes(process.arch));
const output = resolve(process.argv[2]);
mkdirSync(output, {recursive: true});
const cc = process.env.CC || 'gcc';
const root = import.meta.dirname;
const build = (args) => execFileSync(cc, args, {cwd: output, stdio: 'inherit'});
const {c} = compileSource('PRINT "WINDOWS BRIDGE"\nPRINT @usr$\nIF INKEY(0)<>65 THEN QUIT 9\nQUIT 7\n',
    {target: 'native', allowNativeGraphics: true, filename: 'bridge-probe.bas'});
writeFileSync(join(output, 'worker.c'), c);
build(['-std=c99', '-O1', '-Dmain=crispbasic_sdl_editor', '-DCRISPBASIC_SDL_IN_PROCESS',
    '-include', join(root, 'in-process-worker.h'), '-c', 'worker.c', '-o', 'worker.o']);
build(['-std=c99', '-shared', '-static-libgcc', 'worker.o', join(root, 'in-process-bridge.c'), '-lm', '-o', 'editor.dll']);
build(['-std=c99', '-municode', '-static-libgcc', join(root, 'windows-bridge-probe.c'), '-o', 'probe.exe']);
const host = verifyNativeCompiledExecutable(readFileSync(join(output, 'probe.exe')));
execFileSync(join(output, 'probe.exe'), [join(output, 'editor.dll')], {stdio: 'inherit', timeout: 15000});
writeFileSync(join(output, 'summary.json'), JSON.stringify({host, vdu: true, preferencesPath: true, input: true, exitCode: 7}, null, 2) + '\n');
