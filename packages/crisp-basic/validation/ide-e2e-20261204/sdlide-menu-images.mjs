#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Capture SDLIDE's menus without putting a window on the desktop.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {promisify} from 'node:util';
import {decodeInterpreterSource} from '../../src/detokenize.mjs';
import {fastSDLIDEMenus, readableSDLIDEMenus} from '../../src/sdlide-menus.mjs';
import {prepareSource} from '../../src/source.mjs';

const [pack, out, ...flags] = process.argv.slice(2);
const cocoa = flags.includes('--hidden-cocoa');
if (!pack || !out || flags.some(flag => !['--hidden-cocoa', '--readable-menus', '--fast-menus', '--all', '--dark'].includes(flag)))
    throw new Error('Usage: sdlide-menu-images.mjs STAGED_RUNTIME NEW_OUTPUT_DIRECTORY [--hidden-cocoa] [--readable-menus] [--fast-menus] [--all] [--dark]');
const runtime = resolve(pack), output = resolve(out);
const digest = value => createHash('sha256').update(value).digest('hex');
const {bbcSDL} = JSON.parse(await readFile(new URL('../../ide/upstream.lock.json', import.meta.url)));
const entry = bbcSDL.files.find(file => file.name === 'SDLIDE');
const bytes = await readFile(join(runtime, entry.path));
assert.equal(digest(bytes), entry.sha256);
const original = decodeInterpreterSource(bytes, {filename: entry.path});
let source = flags.includes('--readable-menus') ? readableSDLIDEMenus(original) : original;
if (flags.includes('--fast-menus')) source = fastSDLIDEMenus(source);
if (flags.includes('--dark')) {
    const preference = 'Darkmode%    = VALFNgetINIstring(IniFile$, "darkmode", "0")';
    assert.equal(source.split(preference).length, 2);
    source = source.replace(preference, 'Darkmode% = TRUE');
}
const main = 'minx% = 0\nmaxy% = 0\nREPEAT';
const beforeDraw = 'DEF FNmenu(D%, m$(), m%(), X%, Y%)';
// Capture the first complete frame. A menu can wait in its input loop
// without another redraw.
const afterDraw = 'PROCdrawstatusbar(D% - IDMENU1 + 1, FALSE, FALSE)';
assert.equal(source.split(main).length, 2);
assert.equal(source.split(beforeDraw).length, 2);
assert.equal(source.split(afterDraw).length, 2);
const run = promisify(execFile);
await mkdir(output);

const menus = [['File', 17], ['Edit', 62], ['Utilities', 121], ['Options', 193], ['Run', 251], ['Help', 302]];
for (const [index, [label, x]] of menus.entries()) {
    if (!flags.includes('--all') && !['File', 'Run'].includes(label)) continue;
    const menu = 'IDMENU' + (index + 1);
    const directory = await mkdtemp('/tmp/crispbasic-ide-menu-');
    try {
        for (const asset of ['SDLIDE.bmp', 'SDLIDEdark.bmp'])
            await copyFile(join(runtime, 'examples/tools', asset), join(directory, asset));
        const screenshot = join(directory, 'menu.bmp');
        const click = `DIM crispEvent%% 55
!crispEvent%% = &401
crispEvent%%?16 = 1 : crispEvent%%?17 = 1 : crispEvent%%?18 = 1
crispEvent%%!20 = ${x} : crispEvent%%!24 = 9
SYS "SDL_PushEvent", crispEvent%% TO crispPushed%
REPEAT`;
        const instrumented = source.replace(main, main.replace('REPEAT', click))
            .replace(beforeDraw, beforeDraw + '\nPROChilite(' + menu + ')')
            .replace(afterDraw, afterDraw + '\nOSCLI "SCREENSAVE menu.bmp" : QUIT');
        const program = join(directory, basename(entry.path, '.bbc') + '.bas');
        await writeFile(program, prepareSource(instrumented, {filename: program}).numberedSource, 'latin1');
        const env = {...process.env, CRISP_BASIC_SOURCE: program, CRISP_BASIC_PROGRAM_PATH: program, CRISP_BASIC_BATCH: '1',
            CRISP_BASIC_CWD: directory, CRISP_BASIC_VDU_STDOUT: '1',
            SDL_VIDEODRIVER: cocoa ? 'cocoa' : 'dummy', SDL_MAC_BACKGROUND_APP: '1', SDL_RENDER_VSYNC: '0',
            SDL_AUDIODRIVER: 'dummy', TMPDIR: directory, CRISPBASIC_SDL_TEMP_DIR: directory, CFFIXED_USER_HOME: directory};
        if (cocoa) delete env.SDL_RENDER_DRIVER;
        else env.SDL_RENDER_DRIVER = 'software';
        await run(join(runtime, 'bbcsdl'), [program, '-hidden'], {
            cwd: directory, timeout: 40000, killSignal: 'SIGKILL',
            env
        }).catch(error => {
            throw new Error('SDLIDE ' + label + ' capture failed: ' + JSON.stringify(error.stdout?.slice(-500)), {cause: error});
        });
        const image = await readFile(screenshot);
        assert.equal(image.subarray(0, 2).toString(), 'BM');
        await copyFile(screenshot, join(output, label + '.bmp'));
        console.log(label + ' ' + digest(image));
    } finally {
        await rm(directory, {force: true, recursive: true});
    }
}
