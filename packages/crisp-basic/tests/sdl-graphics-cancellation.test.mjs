// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {patchSDLWebEventQueue} from '../sdl/patch-web.mjs';

const exec = promisify(execFile);
const between = (source, begin, end) => {
    assert.equal(source.split(begin).length, 2, 'one production start: ' + begin);
    const start = source.indexOf(begin), finish = source.indexOf(end, start);
    assert.ok(finish > start, 'production end: ' + end);
    return source.slice(start, finish);
};

// Small independent event-queue fixture with the pinned adapter's existing
// synchronization shape. The production patcher supplies cancellation logic;
// the fixture does not reimplement that logic or copy its expected result.
const queue = `void pushev (int code, void *data1, void *data2)
{
    SDL_Event event = {code, data1, data2};
    while (SDL_SemValue (Sema4))
        SDL_SemWait (Sema4);
    SDL_AtomicIncRef ((SDL_atomic_t*) &nUserEv);
    while (BBC_PushEvent (&event) <= 0)
\t\tSDL_Delay (1) ;
    while (nUserEv >= MAX_EVENTS)
\t\tSDL_Delay (1) ;
}
size_t waitev (void)
{
\tSDL_SemWait (Sema4) ;
    return iResult;
}
void trap (void)
{
    while (bBackground)
\t\t\tSDL_Delay (5) ;
    if (flags & KILL) error(-1, NULL);
    if (flags & ESCFLG) {
        flags &= ~ESCFLG;
        quiet();
        error(17, NULL);
    }
}
void oswrch (unsigned char vdu)
{
}
int fixture_loader(void) {
    int crisp_result = basic(progRAM, userTOP, 0);
    pushev(EVT_QUIT, NULL, (void *)(intptr_t)(crisp_result == 256 ? 0 : crisp_result));
    return crisp_result;
}
`;

test('production graphics cancellation releases pending queries and consumed shutdown wakes', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-sdl-graphics-cancel-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const root = fileURLToPath(new URL('../', import.meta.url));
    const [host, debug, fixture] = await Promise.all([
        readFile(new URL('../sdl/web-host.c', import.meta.url), 'utf8'),
        readFile(new URL('../sdl/web-debug.h', import.meta.url), 'utf8'),
        readFile(new URL('./fixtures/sdl-graphics-cancellation.c', import.meta.url), 'utf8')
    ]);
    const patched = patchSDLWebEventQueue(queue);
    const source = fixture
        .replace('/* PRODUCTION_DISPATCH */',
            between(host, 'static int32_t crisp_request_buffer', '\n#include "web-backdrop.h"') +
            between(host, 'static int crisp_sdl_stream_finish(int code)', '\nEMSCRIPTEN_KEEPALIVE int32_t *crisp_sdl_request_buffer') +
            between(host, 'EMSCRIPTEN_KEEPALIVE int32_t *crisp_sdl_request_buffer', '\n/* Test hook:') +
            between(host, 'EMSCRIPTEN_KEEPALIVE unsigned char *crisp_sdl_request_bytes_buffer',
                '\nEMSCRIPTEN_KEEPALIVE void crisp_sdl_stop'))
        .replace('/* PRODUCTION_DEBUG_SHUTDOWN */', between(debug, 'void crisp_web_debug_shutdown(void)',
            '\nEMSCRIPTEN_KEEPALIVE int crisp_sdl_debug_command'))
        .replace('/* PATCHED_EVENT_QUEUE */', between(patched,
            'extern void crisp_sdl_stream_check_cancelled(void);', '\nextern void crisp_sdl_capture') +
            between(patched, 'void crisp_sdl_stream_notify_exit(int code)', '\nvoid oswrch') +
            patched.slice(patched.indexOf('int fixture_loader(void)')));
    const path = join(directory, 'probe.c'), binary = join(directory, 'probe');
    await writeFile(path, source);
    await exec(process.env.CC || 'cc', ['-std=c99', '-O2', '-Wall', '-Wextra', '-Werror',
        '-pthread', '-I', join(root, 'sdl'), path, '-o', binary]);
    const result = await exec(binary, [], {timeout: 15000});
    assert.equal(result.stdout, 'VDU rollover order; pending waits; consumed wake; full queues; final events; background cancellation; physical Escape; owning-thread cancellation\n');
    assert.equal(result.stderr, '');
});
