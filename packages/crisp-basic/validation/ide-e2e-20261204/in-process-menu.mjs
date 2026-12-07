#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Measure the same Run-menu workload in the interpreter, native mailbox, and
// an ARM64 macOS in-process probe. This does not run the whole compiled IDE
// in process. Usage: node in-process-menu.mjs RUNTIME_PACK NEW_OUTPUT_DIR
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {promisify} from 'node:util';
import {compileSource} from '../../src/compiler/index.mjs';
import {runCompiledNativeSDL} from '../../src/run-compiled-native-sdl.mjs';

const [pack, output] = process.argv.slice(2);
if (process.platform !== 'darwin' || !pack || !output)
    throw new Error('Usage on macOS: in-process-menu.mjs RUNTIME_PACK NEW_OUTPUT_DIR');
const runtimePack = resolve(pack), directory = resolve(output), execute = promisify(execFile);
await mkdir(directory);
const repetitions = 24;
const source = `MODE 8
DIM item$(11)
item$() = "Run Program", "Debug Program", "Profile Program", "Stop", "Pause", "Step Into", "Step Over", "Run To Cursor", "Immediate Mode", "Toggle Breakpoint", "Clear Breakpoints", " "
PROCmenu
start%=TIME
FOR trial%=1 TO ${repetitions}
PROCmenu
NEXT
elapsed%=TIME-start%
colour%=TINT(204,450)
VDU 4
PRINT "MENU ";elapsed%;",";maxwidth%;",";colour%
END
DEF PROCmenu
*REFRESH OFF
GCOL 0,7
RECTANGLE FILL 200,200,600,400
maxwidth%=0
FOR row%=0 TO 11
w%=WIDTH(item$(row%))
IF w%>maxwidth% maxwidth%=w%
GCOL 0,0
MOVE 220,570-row%*30
VDU 5
PRINT item$(row%);
NEXT
*REFRESH
*REFRESH ON
c%=POS
ENDPROC
`;
const env = {SDL_VIDEODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1', SDL_RENDER_DRIVER: 'software',
    SDL_AUDIODRIVER: 'dummy', CRISP_BASIC_VDU_STDOUT: '1'};
const sourceFile = join(directory, 'menu.bas'), cFile = join(directory, 'menu.c');
const executable = join(directory, 'menu'), library = join(directory, 'menu.dylib');
await writeFile(sourceFile, source);
await writeFile(cFile, compileSource(source, {filename: 'menu.bas', allowNativeGraphics: true}).c);
const cc = process.env.CC || 'cc', common = ['-std=c99', '-O2', cFile];
await execute(cc, [...common, '-lm', '-o', executable]);
await execute(cc, [...common, '-dynamiclib', '-undefined', 'dynamic_lookup', '-Dmain=crispbasic_menu_probe',
    '-DCRISPBASIC_SDL_IN_PROCESS_PROBE', join(import.meta.dirname, 'in-process-menu.c'), '-lm', '-o', library]);
const bootstrap = join(directory, 'in-process.bas');
await writeFile(bootstrap, `SYS "dlopen","${library.replaceAll('"', '""')}",2 TO lib%%
IF lib%%=0 THEN ERROR 254,"dlopen failed"
SYS "dlsym",lib%%,"crispbasic_menu_probe" TO entry%%
IF entry%%=0 THEN ERROR 254,"dlsym failed"
SYS entry%%,0,0 TO status%
QUIT status%
`);
const runInterpreter = path => execute(process.execPath, [join(import.meta.dirname, '../../scripts/run-sdl-native.mjs'), path],
    {cwd: directory, env: {...process.env, ...env, CRISP_BASIC_SDL_RUNTIME_PACK: runtimePack}, encoding: 'latin1', timeout: 90000});
function observations(output) {
    const found = /MENU +([0-9]+), *([0-9]+), *([0-9]+)/.exec(output);
    assert.ok(found, 'no menu observation in ' + JSON.stringify(output.slice(-300)));
    const [, centiseconds, width, colour] = found.map(Number);
    return {centiseconds, msPerMenu: centiseconds * 10 / repetitions, width, colour};
}
const interpreter = observations((await runInterpreter(sourceFile)).stdout);
const mailboxRun = await runCompiledNativeSDL(executable, {cwd: directory, timeoutMs: 90000,
    sdl: {runtimePack, startupTimeoutMs: 30000, env}});
assert.equal(mailboxRun.exitCode, 0, mailboxRun.stderr.toString());
const mailbox = {...observations(mailboxRun.stdout.toString('latin1')), requests: mailboxRun.requests.length};
const inProcess = observations((await runInterpreter(bootstrap)).stdout);
for (const result of [mailbox, inProcess]) {
    assert.equal(result.width, interpreter.width);
    assert.equal(result.colour, interpreter.colour);
}
const report = {repetitions, interpreter, mailbox, inProcess};
await writeFile(join(directory, 'menu-timing.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
