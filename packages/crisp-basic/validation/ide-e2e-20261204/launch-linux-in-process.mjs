// SPDX-License-Identifier: BSD-3-Clause
import {spawn} from 'node:child_process';
import {constants} from 'node:fs';
import {copyFile, mkdir, mkdtemp, readdir, rm, symlink} from 'node:fs/promises';
import {constants as osConstants, homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {observeProcess, stopOwnedProcess} from './scripts/ide-process-lifecycle.mjs';
import {resolveSDLIDEDocument} from './src/sdlide-document.mjs';

const name = process.argv[2];
if (!['SDLIDE', 'touchide'].includes(name)) throw new Error('Unknown compiled IDE: ' + name);
const document = await resolveSDLIDEDocument(name, process.argv.slice(3));
const resources = resolve(import.meta.dirname, '..');
const program = join(resources, 'program', name);
const runtime = join(resources, 'runtime');
const base = resolve(process.env.CRISPBASIC_IDE_PREVIEW_HOME ??
    join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'CrispBASIC IDE In Process'));
const work = join(base, name, 'Workspace'), preferences = join(base, name, 'Preferences');
const demo = join(work, 'hello.bbc');
const headless = process.env.CRISPBASIC_IDE_PREVIEW_HEADLESS === '1';

async function seed(source, destination) {
    try { await copyFile(source, destination, constants.COPYFILE_EXCL); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
}

let interrupt, child, temporary, interrupted;
const interruption = new Promise(resolveInterrupt => { interrupt = resolveInterrupt; });
function stop(signal) {
    interrupted = signal;
    interrupt(null);
}
const signals = ['SIGHUP', 'SIGINT', 'SIGTERM'];
for (const signal of signals) process.on(signal, stop);
try {
    await Promise.all([mkdir(work, {recursive: true}), mkdir(preferences, {recursive: true})]);
    for (const file of await readdir(program)) {
        if (/[.](bbc|bmp)$/.test(file)) await seed(join(program, file), join(work, file));
    }
    await seed(join(resources, 'hello.bbc'), demo);
    // BBCSDL creates @tmp$ in XDG_DATA_HOME/tmp and @usr$ in BBCBasic.
    // Keep sessions' temporary BASIC files private while retaining settings.
    temporary = await mkdtemp('/tmp/crispbasic-ide-');
    await symlink(preferences, join(temporary, 'BBCBasic'), 'dir');
    if (!interrupted) {
        const env = {...process.env,
            XDG_DATA_HOME: temporary,
            LD_LIBRARY_PATH: [runtime, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':'),
            CRISP_BASIC_SOURCE: join(program, 'dispatcher.bas'),
            CRISP_BASIC_PROGRAM_PATH: join(work, 'dispatcher.bas'),
            CRISP_BASIC_CWD: work,
            CRISP_BASIC_BATCH: '1',
            CRISPBASIC_IN_PROCESS_LIBRARY: join(program, 'editor.so'),
            SDL_RENDER_DRIVER: 'software',
            ...(headless ? {SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'} : {})
        };
        const x11 = env.SDL_VIDEODRIVER === 'x11' ||
            (!env.SDL_VIDEODRIVER && env.DISPLAY && !env.WAYLAND_DISPLAY && !env.WAYLAND_SOCKET &&
                env.XDG_SESSION_TYPE !== 'wayland');
        // Keep SDL's software renderer on the native X11 window surface.
        if (x11 && env.SDL_FRAMEBUFFER_ACCELERATION === undefined) env.SDL_FRAMEBUFFER_ACCELERATION = '0';
        if (name === 'SDLIDE') env.CRISPBASIC_IN_PROCESS_DOCUMENT = document ?? demo;
        else delete env.CRISPBASIC_IN_PROCESS_DOCUMENT;
        child = observeProcess(spawn(join(runtime, 'bbcsdl'), [], {cwd: work, env, detached: true, stdio: 'inherit'}));
        const result = await Promise.race([child.completion, interruption]);
        if (result) process.exitCode = result.code ?? 128 + osConstants.signals[result.signal];
    }
} finally {
    try {
        if (child) await stopOwnedProcess(child);
    } finally {
        if (temporary) await rm(temporary, {recursive: true, force: true});
        for (const signal of signals) process.off(signal, stop);
        if (interrupted) process.exitCode = 128 + osConstants.signals[interrupted];
    }
}
